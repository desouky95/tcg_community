# CAT-019: Limit promotions to registered customers

## Outcome and scope

From a promotion's admin page, administrators make a promotion usable only by signed-in (registered) customers. Combined with Medusa's built-in promotion limit, per-customer campaign budget, and campaign dates, this runs "first N registered customers between two dates" promotions. Limiting guests by IP is out of scope: shared mobile IPs block real customers and guest emails are not verified.

## Requirements

- A widget on the promotion details page shows a **Registered customers only** checkbox for every promotion type.
- Checking it adds the promotion rule `customer.has_account eq "true"` through `/admin/promotions/:id/rules/batch`. Unchecking removes that rule.
- Registered shoppers' Medusa customers have `has_account: true` (set by `store/community/customer-link`); guest checkout customers have `false`, so the rule rejects guest carts.
- Built-in Medusa rule sections do not show `customer.has_account` rules, and do not delete them when other rules are edited.
- Storefront advertising: an automatic promotion targeting chosen cards shows its label on cards and product pages, with `Members only` when this rule is set (SHOP-002, SHOP-003).
- First N customers in a time range is configured with built-in admin fields: promotion **Limit** = N, campaign **Start/End date**, campaign budget **Usage by attribute = Customer ID, limit 1**.

## Acceptance and verification

- With the box checked, a signed-in customer's cart accepts the code; a guest cart gets `not_applicable` from `POST /store/carts/:id/promo-code`.
- An automatic promotion with the box checked applies only to signed-in customers' carts.
- After reloading the page, the checkbox shows the saved state. Editing built-in rules keeps the rule.
- With limit N and a 1-per-customer budget, the (N+1)th order or a second order by the same customer does not get the discount.
- Manual check: admin promotion page in `apps/backend` dev, cart adjustments through the store API.

## UI Page Used

- `apps/backend/src/admin/widgets/promotion-registered-only.tsx` (zone `promotion.details.after`)

## Backend API Route Used

- `GET /admin/promotions/:id` (Medusa core)
- `POST /admin/promotions/:id/rules/batch` (Medusa core)
- `POST /store/carts/:id/promo-code`
- `POST /store/community/customer-link`

## Related Files

- `apps/backend/src/admin/widgets/promotion-registered-only.tsx`
- `apps/backend/src/admin/lib/client.tsx`
- `apps/backend/src/api/store/community/customer-link/route.ts`
- `apps/backend/src/api/store/carts/[id]/promo-code/route.ts`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
