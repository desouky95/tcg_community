# 008 — Per-product payment provider blocklist with fallback

| Field | Value |
|---|---|
| Status | in QA |
| Owner | Scout |
| Worktree | /Users/ismailmoustafa/orca/workspaces/tcg_community/payment-provider-blocklist (Orca) |
| Branch | feat/payment-provider-blocklist |
| Complexity | critical (payment flow) |
| Workflow | Atlas spec -> Forge -> Atlas review -> Scout QA |

## Objective

Admins can block specific payment providers for specific products and choose one
fallback provider per region. At checkout, the cart shows the region's providers minus
every provider blocked by any product in the cart. If no provider is left, checkout
shows only the fallback provider. The backend enforces the same rule.

## Context

- Medusa backend: `apps/backend`. Payment providers are linked to regions only.
  Providers: `pp_system_default` (manual), `pp_instapay_offline`, `pp_cod_offline`
  (`apps/backend/src/modules/offline-payment/service.ts`, registered in `apps/backend/medusa-config.ts`).
- Region payment settings (InstaPay URL, WhatsApp) live in region metadata:
  `apps/backend/src/lib/offline-payment-settings.ts`,
  `apps/backend/src/api/admin/payment-settings/{route,validators}.ts`,
  admin page `apps/backend/src/admin/routes/payment-settings/page.tsx`,
  store route `apps/backend/src/api/store/payment-instructions/route.ts`.
- Checkout lists, filters and selects providers in
  `apps/public-web/src/lib/commerce/checkout-actions.ts` (`selectShipping`, `selectPayment`, InstaPay check near line 82).
- Cart validation hooks pattern: `apps/backend/src/workflows/hooks/product-availability.ts`
  (`completeCartWorkflow.hooks.validate`).
- PRD to update: `docs/prds/storefront/shop-005-checkout.md`.
- Follow `apps/backend` and `apps/public-web` `AGENTS.md`. No tests unless the user asks.

## Requirements

1. **Storage**
   - Product blocklist: `product.metadata.blocked_payment_providers: string[]` (provider ids).
   - Fallback: `region.metadata.fallback_payment_provider: string` (provider id, must be enabled in that region).
2. **Rule** (one shared backend function, e.g. in `src/lib/`):
   `allowed = regionProviders − union(blocked of every product in cart)`.
   The fallback provider is never removed by a blocklist.
   If `allowed` (after the existing region/EGP/InstaPay-settings eligibility) is empty, return `[fallback]`.
   If no fallback is set and nothing is left, return `[]`.
3. **Store API**: new route returning the allowed providers for a cart, e.g.
   `GET /store/carts/:id/payment-providers`. Storefront uses it instead of filtering
   `listPaymentProviders` itself, while keeping the existing EGP / Egypt / InstaPay-settings eligibility.
4. **Enforcement**: reject a payment session or cart completion whose provider is not in
   `allowed` (validate hook on `completeCartWorkflow`, and on payment-session creation if a hook is available),
   with a clear `NOT_ALLOWED` message. Read current product metadata at completion time.
5. **Admin (Payment settings page)**:
   - Per region: pick a fallback provider from that region's enabled providers.
   - Per provider: pick products that block it (product search/picker), saved to product metadata.
   - Admin API validates provider ids against the region's enabled providers and product ids exist.
   Use existing admin patterns from the `building-admin-dashboard-customizations` skill.
6. **Storefront**: show only the returned providers; if the list is empty, show
   "No payment method is available for these items" and block placing the order.

## Out of scope

- Allowlists, per-variant or per-category rules, blocking items from being added to the cart.
- New payment providers or changes to provider behaviour.
- `apps/web` (only `apps/public-web` has checkout).

## Acceptance criteria

- [x] Product A blocks COD → cart with A shows Manual + InstaPay (if configured), not COD.
- [x] A blocks COD, B blocks InstaPay → cart with A+B shows only Manual.
- [x] Every provider blocked by the cart → only the region fallback is shown and works end to end.
- [x] Fallback is listed in a product blocklist → still offered.
- [x] No fallback and nothing left → storefront message, order cannot be placed.
- [x] Calling the Store API directly with a blocked provider fails at cart completion.
- [x] Admin can set the fallback and block lists on the Payment settings page; changes persist after reload.
- [x] Carts without blocked products behave exactly as today.
- [x] `shop-005-checkout.md` PRD updated.

## Edge cases and risks

- Product blocks change after a payment session exists → completion re-checks and fails with a clear message.
- Fallback provider later disabled in region → treat as no fallback.
- Fallback = InstaPay with no InstaPay settings → treat as no fallback (do not offer a broken provider).
- Custom card-sale line items without a product → no blocks.
- Unknown provider ids in metadata → ignored.

## Testing

Manual: the acceptance scenarios in the storefront and admin. Typecheck/lint per `AGENTS.md`.
Scout: checkout scenarios above, plus direct API call with a blocked provider.

## Progress

- Done: copied the spec and implemented cart eligibility, session and completion enforcement, admin settings and product picker, storefront integration, and checkout PRD.
- In flight: Atlas review and Scout QA. The eight runtime acceptance criteria above are implemented and pending manual verification.
- Next: verify browser checkout and the admin picker against an isolated Medusa environment. Verify completion with a stale blocked session. A fresh attempt to create a blocked session is rejected before it reaches completion.
- Scope: no `apps/backend/AGENTS.md` exists in this checkout. Followed root guidance, the Medusa skills, and the scoped storefront guidance.

### Checks run

| Command | Result |
|---|---|
| `pnpm --filter @tcg/emails build` | Passed. Generated the local dependency types used by the backend. |
| `pnpm --filter @tcg/medusa exec tsc --noEmit --pretty false` | Passed, including generated Medusa graph types. |
| `pnpm --filter @tcg/medusa lint` | Passed with 14 existing warnings in unchanged files. |
| `pnpm --filter @tcg/public-web typecheck --incremental false --pretty false` | Passed. |
| `pnpm --filter @tcg/public-web run lint` | No lint script or scoped ESLint config. |
| Direct ESLint via its Node API with the workspace's TypeScript and React Hooks recommended rules | Failed with 39 errors and one warning across 153 public-web source files. The same paths, lines and rule IDs were reported for branch HEAD. The three changed storefront files had one existing `react-hooks/set-state-in-effect` error in `use-checkout.ts`. |
| `pnpm --filter @tcg/medusa build` | Admin bundle compiled. Server compilation failed with TS2353 on existing middleware `policies` declarations. |
| `git diff --check` | Passed. |

### Changed files

- `apps/backend/src/admin/routes/payment-settings/page.tsx`
- `apps/backend/src/admin/routes/payment-settings/product-blocklist.tsx`
- `apps/backend/src/api/admin/payment-settings/blocklist/route.ts`
- `apps/backend/src/api/admin/payment-settings/route.ts`
- `apps/backend/src/api/admin/payment-settings/validators.ts`
- `apps/backend/src/api/cart-payment-session.ts`
- `apps/backend/src/api/middlewares.ts`
- `apps/backend/src/api/store/carts/[id]/payment-providers/route.ts`
- `apps/backend/src/lib/cart-payment-providers.ts`
- `apps/backend/src/lib/offline-payment-settings.ts`
- `apps/backend/src/workflows/hooks/product-availability.ts`
- `apps/public-web/app/(shared-layout)/checkout/checkout.tsx`
- `apps/public-web/app/(shared-layout)/checkout/use-checkout.ts`
- `apps/public-web/src/lib/commerce/checkout-actions.ts`
- `docs/prds/storefront/shop-005-checkout.md`
- `docs/tasks/008-product-payment-provider-blocklist.md`

## Review findings

Atlas review, 2026-12-10, uncommitted working tree on feat/payment-provider-blocklist. No blocking findings.

| ID | Severity | Location | Finding | Status |
|---|---|---|---|---|
| R1 | minor (UX) | apps/backend/src/admin/routes/payment-settings/product-blocklist.tsx:14 | The picker pages through every product. An admin can't see which products currently block a provider without searching or paging. Consider a "blocked only" filter. | open, optional |
| R2 | nit | apps/public-web/src/lib/commerce/checkout-actions.ts (paymentUnavailable) | The storefront detects payment-unavailable errors by exact backend message text. If the backend message changes, these fall back to the generic error. | open, optional |
| R3 | nit | apps/backend/src/api/store/payment-instructions/route.ts | No storefront caller is left. Keep it only if another client (for example mobile) uses it. | open, ask owner |
| R4 | info | apps/backend/src/lib/cart-payment-providers.ts | The fallback is listed whenever it is eligible, even when other providers remain. This matches the spec (fallback is never blocked). | accepted |

Verified by reading code: body parser runs before route middlewares, Medusa wraps async middlewares, completeCartFields includes payment sessions, and the complete route returns NOT_ALLOWED as an error with its message. Not verified: runtime behaviour, and whether the TS2353 build failure also exists on main.

## QA findings

Scout QA, 2026-12-10, isolated disposable environment (ephemeral local Postgres `medusa_qa`, local Medusa backend `:9001`, local `apps/public-web` `:3001`, local Adonis guest-checkout stub `:3339`, synthetic regions Egypt/EGP + US/USD, synthetic products A–D). All disposable containers and processes were stopped and removed after QA.

### Scenario results

| # | Scenario | Result | Notes |
|---|---|---|---|
| 1 | Product A blocks COD → Manual + InstaPay, not COD | passed | Verified via `GET /store/carts/:id/payment-providers` (`Cache-Control: no-store`, `instapay` populated) and storefront `/checkout?step=payment` (Manual payment + InstaPay radios only; no Cash on delivery). |
| 2 | A blocks COD, B blocks InstaPay → A+B shows only Manual | passed | Verified via Store API (`["pp_system_default"]`, `instapay: null`) and storefront `/checkout?step=payment` (Manual payment radio only). |
| 3 | Cart blocks every provider → only region fallback shown, order placed | passed | With A/B/C blocking COD/InstaPay/Manual and Egypt fallback = `pp_system_default`, Store API and storefront showed only Manual; order completed end to end in both API (`order_01M9G2SHTJ2XGB6SFZTKV8WMCE`) and storefront browser (`#3`). |
| 4 | Fallback is in a product's blocklist → still offered | passed | With fallback = `pp_system_default` and Product C blocking `pp_system_default`, Manual remained offered in Store API and storefront checkout. Also verified edge cases: fallback = `pp_instapay_offline` without InstaPay settings and fallback removed from region both yield `[]`. |
| 5 | No fallback and nothing left → storefront message, order cannot be placed | passed | Store API returned `[]` and rejected direct session creation (`400 not_allowed`, `"No payment method is available for these items"`). Storefront rendered exact message `"No payment method is available for these items"` with `Review order` button disabled. |
| 6 | Stale session (select COD → block COD in admin → Place order) | failed | See QA1. Backend rejected completion (`400 not_allowed`) and storefront displayed `"The selected payment method is no longer available for these items. Choose another payment method."`, but checkout returned to Step 2 Delivery (`?step=delivery`) instead of Step 3 Payment (`?step=payment`). Clicking `Continue to payment` refreshed providers (COD removed) and switching to Manual completed order `#5`. |
| 7 | Direct Store API rejects blocked session creation and blocked completion | passed | `POST /store/payment-collections/:id/payment-sessions` with blocked `pp_cod_offline` returned `400 not_allowed`. Stale COD session on `POST /store/carts/:id/complete` returned `400 not_allowed`; switching session to `pp_system_default` succeeded (`200 order`). |
| 8 | Admin Payment settings set/clear fallback & blocks, persist after reload, invalid IDs rejected | passed | Admin UI (`/app/payment-settings`): set fallback `pp_system_default`, saved, persisted after reload; cleared to `No fallback`, persisted after reload; checked and unchecked `QA Product A` under `pp_cod_offline`, both states persisted after reload. API rejected invalid fallback (`400`), invalid blocklist provider (`400`), and nonexistent product (`404`). |
| 9 | Cart with no blocked products, and non-Egypt cart | passed | Egypt cart with unblocked Product D showed all 3 providers (Manual first, COD, InstaPay) in API and storefront. Non-Egypt US/USD cart (even with all 3 providers linked to US region) showed only Manual (`instapay: null`) in API and storefront. |
| 10 | Card-sale line items without a product don't break provider list | passed | Verified via `GET /store/carts/:id/payment-providers` with both a cart containing only a `product_id = NULL` card-sale line item (`200`, all 3 providers) and a mixed cart with Product A (blocking COD) + a `product_id = NULL` card-sale line item (`200`, Manual + InstaPay). Also verified unknown/non-string provider IDs in product metadata are ignored. |

### Issues found

| ID | Severity | Area | Expected | Actual | Steps | Evidence | Status |
|---|---|---|---|---|---|---|---|
| QA1 | medium | Storefront checkout (`apps/public-web/app/(shared-layout)/checkout/use-checkout.ts:441,469`) | When placing an order with a stale blocked payment session (or submitting a newly blocked provider on step 3), the order is rejected and checkout returns directly to **Payment selection** (step 3, `?step=payment`) with refreshed allowed providers. | Order completion is rejected (`400 not_allowed`) and the alert `"The selected payment method is no longer available for these items. Choose another payment method."` is shown, **but** checkout navigates back to **Step 2: Delivery** (`?step=delivery`) with Step 3 (`3. Payment`) disabled. The user sees the payment error below the Delivery address form and must click `Continue to payment` again to reload providers and pick another method. Cause: `use-checkout.ts` calls `advanceTo(1)` (`stepKeys[1] === "delivery"`), likely because `providers` are only fetched in `selectShipping`. | 1. With Product A unblocked, walk checkout to Step 3 Payment, pick `Cash on delivery`, click `Review order`. 2. Block `pp_cod_offline` for Product A in Admin. 3. Click `Place order`. | Storefront browser redirected to `http://127.0.0.1:3001/checkout?step=delivery` with `2. Delivery` expanded, `3. Payment` disabled, and alert `"The selected payment method is no longer available for these items. Choose another payment method."` inside the Delivery panel. Recovery succeeded after clicking `Continue to payment` -> selecting `Manual payment` -> Order `#5`. | open |
| QA2 | low | Admin Payment settings (`apps/backend/src/api/admin/payment-settings/route.ts:42`) | Non-Egypt regions should either restrict fallback selection to providers eligible in that region or indicate that Egypt-only offline providers will not apply. | If `pp_cod_offline` or `pp_instapay_offline` is linked to a non-Egypt region (e.g. US/USD), `POST /admin/payment-settings` accepts it as `fallback_payment_provider`. Checkout safely filters it out as ineligible (`payment_providers: []`), so no broken provider is exposed, but the saved fallback silently has no effect. | 1. Enable `pp_cod_offline` on a US/USD region. 2. `POST /admin/payment-settings` with `fallback_payment_provider: "pp_cod_offline"`. 3. Block `pp_system_default` on Product A and fetch `/store/carts/:id/payment-providers` for a US/USD cart. | Admin API returned `200` with `fallback_payment_provider: "pp_cod_offline"`; Store API returned `{ payment_providers: [], instapay: null }`. | open |

## Log

- 2026-12-10 — Atlas — Spec written. User chose blocklist, fallback only when nothing is left, fallback always allowed, admin on Payment settings page.
- 2026-12-10 — Atlas — Dispatched to Forge (Codex) in Orca worktree payment-provider-blocklist; bot inbox unavailable from outside Orca.
- 2026-12-10 — Forge — Implemented the blocklist in the isolated worktree. Installed Medusa has no payment-session creation hook, so Store session creation uses route middleware and completion uses the existing validation hook.
- 2026-12-10 — Forge — Recorded static checks and baseline lint findings. Moved to review with runtime acceptance pending.
- 2026-12-10 — Atlas — Review done (no blocking findings). Handed to Scout (Antigravity) for local QA in this worktree; testing authorized for task 008 scenarios only.
- 2026-12-10 — Scout — Completed local end-to-end QA (Admin UI, Storefront checkout, direct Store/Admin APIs) on a disposable local stack. 9/10 scenarios passed and all 8 runtime acceptance boxes verified; Scenario 6 failed on UX return step (QA1: stale-session rejection returns to Step 2 Delivery instead of Step 3 Payment) plus minor non-Egypt fallback validation note (QA2).
