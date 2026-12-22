# CAT-018: Limit promotions to missing-list cards

## Outcome and scope

From a promotion's admin page, administrators limit an item promotion (fixed amount, percentage, or Buy X Get Y) to cards they choose from one or more missing lists or from any product's variants. The promotion then discounts only those card variants. Order and shipping promotions are out of scope.

## Requirements

- A widget on the promotion details page shows a **Discounted cards** section (target rules) for every promotion that targets items, and a **Cards to buy** section (buy rules) for Buy X Get Y.
- Each section stores a single Medusa promotion rule `items.variant_id in [variant IDs]`. Cards from several lists go into that one rule, because separate rules would all have to match.
- Saving creates or updates the rule through `/admin/promotions/:id/{target-rules|buy-rules}/batch`. Saving an empty selection or choosing Remove (with confirmation) deletes it.
- The picker searches missing lists, lists the chosen list’s cards with search, section and type (rarity) filters, "Select all shown", and inactive cards hidden by default. Selections persist while switching lists.
- The picker can switch to **From any product**: filter by product category, search products (each option shows its categories), and pick that product's variants with the same search, filters and "Select all shown". Selections persist across both sources.
- The widget lists the selected cards grouped by product (missing list) with its categories, and counts selected cards that no longer exist. Those cards are dropped on the next save.
- An active promotion with no target rules shows a warning, because it discounts every item.
- A Buy X Get Y with no buy rules shows a warning, because Medusa never applies it. One with max quantity below its "get" quantity (Medusa defaults max quantity to 1) shows a warning too. A button copies the discounted cards into cards to buy and raises max quantity to the "get" quantity, whichever is needed.
- Storefront promotion badges skip Buy X Get Y promotions with no buy rules.
- Order and shipping promotions show that card targeting does not apply.
- Built-in Medusa promotion rule sections do not show `items.variant_id` rules, and do not delete them when other rules are edited.

- For item Buy X Get Y promotions, add `allow_partial_gifts` with value `true` under **Metadata** to allow fewer gift units. Each group still requires the purchase minimum. A unit cannot count as both a purchase and a gift. The maximum quantity still caps all gifts in the cart.
- Add `show_on_storefront` with value `true` under **Metadata** to advertise an active code promotion and highlight the selected cards. The storefront displays the terms with "With code" and keeps the code private. Compact album badges show the role (Buy/Gift) or the short promotion label. Configure both keys on `MISSING125` after deploying the feature.
- In Medusa's built-in promotion rule editor, the Product picker labels each product as "Title · Collection · Categories · Status", so products with similar titles can be told apart. Other rule attributes keep Medusa's labels.

## Acceptance and verification

- A percentage or fixed promotion limited to some cards of a list discounts only those cards in a cart.
- Buy X Get Y with chosen buy cards and target cards applies only when the cart meets the buy rule.
- For buy 10, get up to 5 with a maximum of at least 10, verify that 9 + 5 and 10 + 0 have no discount, 10 + 3 discounts 3, 10 + 7 discounts 5, and 20 + 8 discounts 8. Verify that variants in both rules cannot serve both roles with the same unit.
- Cards chosen from two lists are all discounted.
- Variants chosen from a non-missing-list product, found through the category filter, are discounted and listed under that product with its category.
- After reloading the page, the widget shows the saved cards. Editing built-in rules keeps the card rule.
- In a promotion's rule editor, search the Product attribute and verify each option shows collection, categories and status; saved product rules still show their labels after reload.
- Manual check: admin promotion page in `apps/backend` dev, cart adjustments through the store API.

## UI Page Used

- `apps/backend/src/admin/widgets/promotion-missing-list.tsx` (zone `promotion.details.after`)

## Backend API Route Used

- `GET /admin/promotions/:id` (Medusa core)
- `POST /admin/promotions/:id` (Medusa core, Metadata editing)
- `POST /store/carts/:id/promo-code` applies the code using Medusa’s promotion engine.
- `POST /admin/promotions/:id/target-rules/batch`, `POST /admin/promotions/:id/buy-rules/batch` (Medusa core)
- `POST /admin/promotions/:id` (Medusa core, max quantity fix)
- `GET /store/promotion-badges`, `GET /store/missing-lists/:product_id/cards` (badges)
- `GET /admin/product-variants` (Medusa core, by ID)
- `GET /admin/product-categories`, `GET /admin/products`, `GET /admin/products/:id` (Medusa core, any-product picker)
- `GET /admin/missing-lists`, `GET /admin/missing-lists/:id`
- `GET /admin/promotions/rule-value-options/:rule_type/product` (Medusa core route, answered by our middleware with richer labels; other attributes fall through)

## Related Files

- `apps/backend/src/admin/widgets/promotion-missing-list.tsx`
- `apps/backend/src/admin/lib/client.tsx`
- `apps/backend/src/lib/promotion-badges.ts`
- `apps/backend/src/api/admin/missing-lists/route.ts`
- `apps/backend/src/api/admin/missing-lists/[id]/route.ts`
- `docs/tasks/005-promotion-missing-list-targeting.md`

- `patches/@medusajs__promotion@2.22.1.patch`
- `apps/backend/src/lib/promotion-badges.ts`
- `apps/backend/src/api/admin/promotions/product-rule-options.ts`
- `apps/backend/src/api/middlewares.ts`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
