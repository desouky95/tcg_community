# SHOP-006: View order

## Outcome and scope

A customer can identify each of their orders with a customer-scoped number and review its items, payment, fulfillment, totals, and shipping address.

## Requirements

- Serialize first-time Adonis-to-Medusa customer linking in the mapping transaction. Verify overlapping account and checkout requests resolve to one customer link.

- Referenced application configuration reads root `.env` names directly: `API_*`, `BACKEND_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Order panels use the shared storefront surface components.

- The storefront account hub presents this feature in its corresponding linkable account tab, using sidebar navigation on desktop and scrollable tabs on mobile.

- Medusa owns order, payment and fulfillment state; enforce customer ownership.
- Assign each customer a chronological order number independent of Medusa’s store-wide display number.
- Show variant-specific line item names, quantities, prices, order totals, payment and fulfillment states, and the saved shipping address.
- A detail request must match both the requested Medusa order ID and the authenticated customer’s linked Medusa customer ID.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.
- Guest order tracking: `/track` takes the order number (`custom_display_id` or `display_id`) and the checkout email or Egyptian mobile. On a match, Medusa returns a signed HMAC token and the page redirects to `/account/orders/[id]?t=<token>`. The same page then reads the order through the public tracking route instead of the account route, shows the store order number, and shows only the governorate and country of the address (no name, street or phone). A wrong order number, contact or token always gives the same not-found answer. `/track` opts out of instant navigation (`instant = false`), like the other shared-layout pages that read request data.
- Tracking lookups are rate limited (`@adonisjs/limiter`, database store, `rate_limits` table): 5 per IP per 15 minutes, plus 20 misses per order number per hour, then a 15-minute block. Only misses count toward the order-number limit and a match clears it, so other people cannot use up a customer's tries. Leading zeros are ignored, so `01024` and `1024` share one count. Each email or phone also gets 10 misses per day across all IPs and order numbers, which stops someone who knows a contact from trying order numbers in sequence. A match does not clear these misses. The contact is stored only as a SHA-256 hash. Someone who knows a contact can use up its tries for the day; the link in the order email still works. Tracking views are limited to 60 per IP per minute.
- Tokens are signed with `BACKEND_ORDER_TRACK_SECRET`, not the service key, so rotating the service key keeps links working. Without that secret, lookups answer 503 and guest emails go out without a link.
- Guest order emails (confirmation and updates) link to `/account/orders/<id>?t=<token>`; account customers keep `/account/orders/<id>`. The order page sends `Referrer-Policy: no-referrer` so the token does not leak.
- An order that is not canceled can be reviewed once from its details page, signed in or through a tracking link. See [SHOP-008](shop-008-manage-storefront-content.md) for review rules.
- The order's Subtotal is the items-only amount: the account order route returns Medusa's `item_subtotal` as `subtotal`, since Medusa's own `subtotal` also counts shipping, which is listed separately.

## Acceptance and verification

- Loading states for order list and order details use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Each customer sees a distinct sequential order reference; an order detail URL returns only that customer’s requested order.
- Order lines distinguish variants when their saved variant title is available; missing addresses and item data have clear fallback states.
- When Medusa has line items and a shipping address saved, the order detail response includes both and the page renders them.
- The order list shows Medusa’s aggregated fulfillment status, including delivered orders, rather than the order lifecycle status.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.
- Tracking: a matching order number plus email or phone redirects to the order view; a changed token, or a token used with another order ID, shows "This tracking link is invalid"; the 6th lookup from one IP within 15 minutes gets `429`; 20 misses on one order number block it for 15 minutes, and a correct lookup clears the count; after 10 misses in a day with one email or phone, every lookup with that contact gets `429`, including from another IP or with a correct order number (not checked at runtime); a guest's order email has a working View order link. Typecheck passes for api, backend and public-web; not checked end to end because Medusa was not running locally. In the Docker dev stack, an unknown order returns the not-found answer through Adonis and Medusa, the 6th lookup gets `429`, and `/track` renders without the uncached-data warning.

## UI Page Used

- apps/public-web/app/(shared-layout)/account/page.tsx
- `/account/orders/[id]` (signed in, or guest with `?t=` token)
- `/track`

## Backend API Route Used

- GET /api/v1/account/commerce/orders
- GET /api/v1/account/commerce/orders/:id
- POST /store/community/account (service-only Medusa bridge)
- POST /api/v1/auth/commerce/track
- GET /api/v1/auth/commerce/track/:orderId?t=
- POST /store/community/order-track (service-only Medusa bridge)

## Related Files
- apps/public-web/src/components/customer-reviews/review-dialog.tsx
- apps/public-web/src/lib/cms/customer-review-actions.ts
- packages/ui-web/src/components/primitives/brand-logo/index.tsx

- apps/api/start/routes/v1/account.routes.ts

- apps/public-web/app/(shared-layout)/account/account-settings.tsx
- apps/public-web/app/(shared-layout)/account/commerce-sections.tsx
- apps/public-web/app/(shared-layout)/account/order-utils.ts
- apps/public-web/app/(shared-layout)/account/orders/[id]/page.tsx
- apps/public-web/app/(shared-layout)/account/orders/[id]/order-details.tsx
- apps/api/app/controllers/commerce_controller.ts
- apps/api/app/services/commerce_customer_service.ts
- apps/backend/src/api/store/community/account/route.ts
- apps/backend/src/api/store/community/order-track/route.ts
- apps/backend/src/lib/order-track-token.ts
- apps/backend/src/subscribers/order-email.ts
- .env.example
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/limiter.ts
- apps/api/config/limiter.ts
- apps/api/database/migrations/1798124043933_create_rate_limits_table.ts
- apps/api/app/services/checkout_guest_service.ts
- apps/api/app/validators/checkout_guest.ts
- apps/public-web/app/(shared-layout)/track/page.tsx
- apps/public-web/app/(shared-layout)/track/track-order-form.tsx
- apps/public-web/src/components/footer-navigation.tsx
- apps/backend/src/modules/card-catalog/service.ts
- apps/backend/src/modules/collection-sale/service.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
