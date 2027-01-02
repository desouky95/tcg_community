# SHOP-011: Save products to wishlist

## Outcome and scope

A shopper can save a product variant to a wishlist from the product page, see the saved count in the storefront header, and review or remove saved items on `/wishlist`. Lists use `@alphabite/medusa-wishlist`. Guests get a list tied to the browser; signed-in shoppers get a list owned by their Medusa customer, so it follows them across devices. On sign-in, the browser's guest list moves onto the account.

Listing, homepage and editorial rail cards also carry a heart that saves the product's first variant (see SHOP-002).

Out of scope: multiple named lists and sharing.

## Requirements

- Guests: persist the wishlist ID in an HTTP-only cookie (`next_pull_wishlist`), created on first save with the publishable key's sales channel.
- Signed-in shoppers: the storefront server gets a one-hour Medusa customer token from Adonis (`GET /account/commerce/token`), which asks Medusa's service-key bridge to sign it for the linked customer. The token never reaches the browser. Guest checkout customers (`has_account: false`) get no token.
- When a signed-in shopper still has a guest cookie, transfer that list to the account and delete the cookie. Keep "Allow multiple wishlists" off in Medusa admin so the plugin merges guest items into the existing account list.
- Saving an already-saved variant removes it; the control exposes its state with `aria-pressed`.
- Keep the header count, product-page toggle and wishlist page in sync through one React Query cache.
- A missing or claimed list behaves as empty; the next save starts a new list.
- Show loading, empty (with a link to the shop), unavailable and update-failure states.
- Show regional price when the store region resolves; otherwise list items without price.
- `/wishlist` is a watchlist, not a checkout: no add-to-cart. It offers grid (default, card art from `ProductCardArt` with a saved heart that removes) and list views through `ViewToggle`; switching views morphs each card into its row with Motion layout animation (art, text, status and remove control keep their elements; reduced motion switches instantly); the choice is remembered per browser in `localStorage` (`next_pull_wishlist_view`).
- Each item shows the listing card status: "Coming Soon" / "Pre-order" from the product type, otherwise "Sold out" when the saved variant tracks inventory, disallows backorder and has no availability in the list's sales channel (`include_inventory_count`). Items keep saved order.
- A saved variant whose product was deleted shows its name and the art field without an image, no link, and can still be removed.
- Loading shows skeletons in the current view; removed items leave with a short motion that respects reduced motion.

## Acceptance and verification

- Verify the heart and quick-add controls are 44px, and that product pages with related products log no hydration mismatch for the heart.
- Save a variant on a product page; header count increments and the button reads "Saved to wishlist".
- Open `/wishlist`; the grid shows the item's image, title, price and status, and links to its product. Switch to list; the row adds the variant. Reload; the chosen view persists. Remove an item in either view; the list and header update.
- Save a sold-out variant and a Pre-order product; each shows its badge in both views.
- Delete the cookie's wishlist in Medusa admin; the page shows the empty state and the next save works.
- Save items as a guest, then sign in; the items appear in the account list and the guest cookie is gone. Sign in on another browser; the same items show.
- Sign out; the header count resets and saved account items are not visible to the next guest.
- With Medusa down, the page shows the unavailable message and product pages still render.

## UI Page Used

- Product detail page — "Save to wishlist" toggle in the purchase panel.
- Shop, category and collection listings, homepage collection sections and editorial product rails — hover heart on each card.
- Storefront header — wishlist link with saved count.
- `/wishlist` — saved items page with grid and list views.

## Backend API Route Used

- `GET /account/commerce/token` (Adonis) — short-lived Medusa customer token for the signed-in user.
- `POST /store/community/account` operation `token` (Medusa, service key) — signs that token for the linked customer.
- `GET /store/sales-channel` — sales channel of the publishable key, used to create the list.
- `GET /store/wishlists`, `POST /store/wishlists/:id/transfer` — find the account list and move a guest list onto it.
- `POST /store/wishlists`, `GET /store/wishlists/:id` — create and read the wishlist; reads pass `items_fields` (inventory flags, product type), `include_inventory_count` and pricing context.
- `POST /store/wishlists/:id/add-item`, `DELETE /store/wishlists/:id/items/:item_id` — save and remove items.

## Related Files

- apps/backend/medusa-config.ts
- apps/backend/src/api/store/sales-channel/route.ts
- apps/backend/src/api/store/community/account/route.ts
- apps/api/app/controllers/commerce_controller.ts
- apps/api/start/routes/v1/account.routes.ts
- apps/public-web/src/lib/commerce/wishlist-actions.ts
- apps/public-web/src/lib/commerce/customer-auth.server.ts
- apps/public-web/src/lib/catalog/product-detail.server.ts
- apps/public-web/src/components/wishlist.tsx
- apps/public-web/src/components/product-card-actions.tsx
- apps/public-web/app/(shared-layout)/wishlist/page.tsx
- apps/public-web/app/(shared-layout)/wishlist/wishlist-items.tsx
- packages/ui-web/src/components/patterns/product-card/index.tsx
- packages/ui-web/src/components/patterns/view-toggle/index.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/_components/purchase-panel.tsx
- apps/public-web/app/(shared-layout)/layout.tsx

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
