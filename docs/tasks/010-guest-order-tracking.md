# 010 — Guest order tracking

| Field | Value |
|---|---|
| Status | implemented (form + redirect + email link; resend not done) |
| Owner | Atlas (Claude) |
| Worktree | — |
| Branch | — |
| Complexity | medium (medusa backend + api + public-web) |
| Workflow | Atlas spec -> Forge -> Atlas review |
| Source | [Kollectx comparison](../audits/kollectx-comparison-2026-12-24.md), P1-5 |

## Objective

A guest who checked out without an account can see their order's status: payment, shipping and delivery, with the courier tracking link. No login is needed.

## Context

- Medusa owns orders. Today, customers see orders only through Adonis: `GET /api/v1/account/commerce/orders/:id` (`apps/api/app/controllers/commerce_controller.ts`). Adonis calls the service-only Medusa bridge `POST /store/community/account`, which needs a login.
- Guest checkout already exists:
  - `apps/backend/src/lib/guest-checkout-proof.ts` signs the cart with an HMAC of `BACKEND_NEXT_PULL_SERVICE_KEY`.
  - `apps/api/app/services/checkout_guest_service.ts` calls Medusa with `x-next-pull-service-key`.
  - `apps/backend/src/api/store/community/order-claim/route.ts` shows how to check the key and read an order through `query.graph`.
- The order emails (`apps/backend/src/subscribers/order-email.ts`) set `orderUrl` only for account customers. Guests get an email with no link back to their order. This is the main gap.
- The order number shown to customers is `custom_display_id || display_id`. `display_id` counts up across the store, so it is easy to guess.
- The courier link already exists: `fulfillments.labels.tracking_url` (https only). The shipped email uses it, through `trackingLink()`.
- No rate limiter exists in `apps/api` or `apps/backend`.

## Options

| Option | How | Pros | Cons |
|---|---|---|---|
| A. Form (what Kollectx does) | `/track` asks for the order number and phone number | Familiar, works without the email | Order number is easy to guess and the phone has few digits, so attackers can try many guesses. Needs a rate limit. |
| B. Signed link (recommended) | Emails carry `/track/<order_id>?t=<hmac(order_id, email)>` | Nothing to guess, no rate limit needed, one tap from email or WhatsApp | A guest who lost the email needs a fallback |
| C. B + form that sends the link (best) | The `/track` form takes the order number and phone or email. On a match it re-sends the signed link by email and never shows the order on the page. | Kollectx's convenience without leaking anything. Wrong guesses learn nothing. | One more email send. Still rate-limit the sends. |

Choose C. Ship B first, because it is the smallest change with the most value. Add the form in the same task if time allows.

## Requirements

Medusa (`apps/backend`):
- `GET /store/community/order-track` is service-only: it checks the `x-next-pull-service-key` header with `timingSafeEqual`, the same way as `order-claim`.
  - Input: `order_id` and `token`. Check the token with an HMAC helper next to `guest-checkout-proof.ts`, e.g. `orderTrackToken(orderId, email)`.
  - Output: a minimal view. Order number, created date, item titles and variants with quantities and totals, payment status, fulfillment status (with `shipped_at` and `delivered_at`), the https tracking URL, and the governorate only.
  - Never return the full address, phone or email.
- `POST /store/community/order-track/resend` (option C) is service-only.
  - Input: the order number, plus the phone or the email.
  - Match `custom_display_id` or `display_id`, then the phone digits on `shipping_address.phone` (use the same normalization as `egyptMobileDigits`) or the email, ignoring case.
  - On a match, send the signed link through the existing notification module (Resend).
  - Always answer `202` with the same body, so a caller cannot learn whether the order exists.
- `order-email.ts`: for guest orders, set `orderUrl` to the signed `/track/...` link. Account customers keep `/account/orders/:id`.

Adonis (`apps/api`):
- Add public routes in the `commerce` group of `auth.routes.ts`: `GET track/:orderId` and `POST track/resend`. Each calls the Medusa bridge through the existing `medusaPost` and fetch pattern of `checkout_guest_service.ts`.
- Add `@adonisjs/limiter` with the database store (Postgres is already set up, so no Redis is needed). Limit `track/resend` to 5 tries per IP per 15 minutes and 3 tries per order number per hour. Limit `track/:orderId` loosely, to 60 per IP per minute.

Storefront (`apps/public-web`):
- `/track/[orderId]` reads `t` and shows the order. Reuse the layout of `account/orders/[id]/order-details.tsx`, read-only, with a "Create an account to keep all your orders" link to signup. Signup already claims guest orders through `order-claim`.
- `/track` shows the form for option C. After submit, it always says "If this order exists, we sent a link to its email."
- Add "Track order" to the footer and the header menu.
- Set `robots: noindex` and `referrer: no-referrer` on both pages, so the token does not leak through the Referer header.
- Add Arabic and English strings in `packages/locale`.

## Out of scope

- Showing the full address or contact details.
- Sending by SMS or WhatsApp. This can come later through the same resend endpoint.
- Rate limits at Cloudflare. They can be added on top later.

## Acceptance criteria

- A guest order's confirmation and shipped emails link to `/track/<id>?t=...`, and the link shows the current status.
- Changing any character of the token, or using it with another order ID, gives the same "not found" page.
- `/track` resend answers the same for orders that exist and orders that do not. The 6th try from one IP within 15 minutes gets `429`.
- An account customer's emails still link to `/account/orders/:id`.
- The PRD is updated: `shop-006` (or a new `shop-012-track-guest-order`) lists the new pages and routes.

## Edge cases and risks

- An order has several fulfillments: list each one with its own tracking link. Do not use `trackingLink()`, which returns nothing when there is more than one.
- If `BACKEND_NEXT_PULL_SERVICE_KEY` rotates, old links stop working. Accept this, because the resend form gets a new link.
- Emails sent before this change have no link. Guests who got them use the resend form.
- A guest order that was claimed into an account: the track link still works, since it is a read-only view.

## Testing

Do not add tests unless the user asks for them. Manual check: place a guest order locally (Mailpit), open the link, tamper with the token, and hit the resend limit.

## Progress

- 2026-12-24: The user chose a form that redirects, with a rate limit (option A plus the signed token from B). `/track` posts the order number plus email or phone to `POST /api/v1/auth/commerce/track`. On a match it redirects to `/account/orders/[id]?t=<token>`, which now serves both account and guest views. Not done: signed links in guest emails, the resend endpoint, header menu link, Arabic strings. See SHOP-006.
- 2026-12-24: Risk fixes. The per-order limit counts misses only (`limiter.penalize`, 20 per hour, 15-minute block). Tokens use their own secret, `BACKEND_ORDER_TRACK_SECRET`. Guest emails carry the signed link. Still not done: resend endpoint, header menu link, Arabic strings.
- 2027-01-02: Enumeration fix. Each email or phone gets 10 misses per day, and a match does not clear them. Order numbers with leading zeros share one per-order count. Still open: `request.ip()` may return Cloudflare's address in production, so the per-IP limit could be shared between shoppers.
