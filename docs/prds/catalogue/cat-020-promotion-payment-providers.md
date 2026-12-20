# CAT-020: Limit promo codes to payment methods

## Outcome and scope

From a promotion's admin page, administrators limit a promotion to chosen payment methods (e.g. InstaPay only). Medusa promotion rules cannot check the payment provider, so the limit is stored in promotion metadata and enforced by the checkout's payment-provider filter. The discount does not change with the chosen method: while the code is on the cart, other methods are hidden.

## Requirements

- A widget on the promotion details page shows a **Payment methods** checkbox per known provider (InstaPay, Cash on delivery, Manual payment). Ticking saves promotion metadata `allowed_payment_providers` (other metadata keys are kept). None ticked allows every method.
- While a cart has a promotion with that metadata, `GET /store/carts/:id/payment-providers` returns only those providers, intersected with region eligibility, product blocks and delivery rules. The region fallback does not bypass the limit. The response's `promotion_rule` names the limiting code, or is null.
- Payment-session creation and cart completion reject other providers through the same filter.
- `POST /store/carts/:id/promo-code` returns 422 `not_applicable` and keeps the previous code when the code would leave a cart that had payment methods with none.
- After a promo change with a delivery method chosen, checkout refreshes the payment methods. If the chosen method is no longer allowed, it is cleared, Review is locked, and the message asks the shopper to choose again. The Payment note reads e.g. "Code SUMMER accepts InstaPay only." or, with a delivery rule too, "Uber Scooter and Code SUMMER accept InstaPay only."

## Acceptance and verification

- Tick InstaPay on a code, apply it at checkout after choosing delivery, and verify only InstaPay shows with the note; remove the code and verify all methods return.
- Choose Cash on delivery, then apply the code: verify the method is cleared and the choose-again message shows.
- With a delivery method limited to Cash on delivery, verify the InstaPay-only code gets "This code doesn’t apply to your cart."
- Start a COD payment session, attach the code through the admin or DB, and verify completion is rejected.
- Reload the admin page and verify the ticks persist.

## UI Page Used

- `apps/backend/src/admin/widgets/promotion-payment-providers.tsx` (zone `promotion.details.after`)
- `/checkout` (SHOP-005)

## Backend API Route Used

- `GET /admin/promotions/:id`, `POST /admin/promotions/:id` (Medusa core)
- `GET /store/carts/:id/payment-providers`
- `POST`/`DELETE /store/carts/:id/promo-code`

## Related Files

- `apps/backend/src/admin/widgets/promotion-payment-providers.tsx`
- `apps/backend/src/admin/routes/payment-settings/provider-label.ts`
- `apps/backend/src/lib/cart-payment-providers.ts`
- `apps/backend/src/api/store/carts/[id]/promo-code/route.ts`
- `apps/public-web/src/lib/commerce/checkout-actions.ts`
- `apps/public-web/app/(shared-layout)/checkout/use-promo-code.ts`
- `apps/public-web/app/(shared-layout)/checkout/use-checkout.ts`
- `apps/public-web/app/(shared-layout)/checkout/checkout.tsx`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
