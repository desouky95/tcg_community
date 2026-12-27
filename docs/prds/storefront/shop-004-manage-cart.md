# SHOP-004: Manage cart

## Outcome and scope

A shopper can add an available product variant and manage quantities or remove items in the cart drawer. A non-empty cart can continue to checkout.

## Requirements

- Legacy card-sale additions return HTTP 410. Checkout rejects existing legacy card-sale lines. Use stock-tracked Missing List variants for individual cards.

- Reject `Coming Soon` products in Medusa cart-creation, add-item, and line-item-update workflow validation hooks, including direct Store API requests and batch missing-list additions. Keep item removal available. Pre-order products follow normal Medusa cart and inventory rules.

- Medusa owns cart pricing and availability; validate the product, variant, region and quantity before adding and show a recoverable error when availability changes.
- Cart product reads request only the fields they check: variant IDs for the variant count, and type, stock and price for adding.
- Show selected variant details when the product has multiple variants, retaining details when variant data is unavailable. Allow quantity changes and removal with accessible controls, and provide a checkout link for a non-empty cart.
- Persist the cart ID in an HTTP-only cookie and provide an accessible review drawer from the header and after adding an item.
- Clear the storefront cart cookie on sign-out so an account-linked cart does not carry over to the next shopper.
- Keep the drawer and header count synchronized through the React Query cart cache; refresh when opening the drawer and cancel stale reads before cart mutations.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Each drawer line puts the image beside the full-width title, with the quantity stepper, remove button and line price on one row below. The title drops below the image when text is enlarged, so nothing is cut off or scrolls sideways.
- Quantity and remove controls stay focusable while a change saves (`aria-disabled`; presses are ignored until it finishes). Removing a line moves focus to the next line, else the previous one, else the drawer title. A polite status announces the new quantity or removal and the subtotal.
- Refreshing an already loaded cart keeps its lines and scroll position on screen; the loader shows only on the first load and when retrying after a failure.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.
- When the cart cookie points to a cart that already became an order (for example after a reload while the order was being placed), the cart reads as empty and the cookie is cleared; adding an item starts a new cart instead of showing an error.
- Each cart drawer line shows its price as `unit_price × quantity`, because store carts don't return `items.total`.
- The cart drawer's Subtotal is the items-only amount (`item_subtotal`); Medusa's `subtotal` also counts shipping once a delivery method is chosen.

## Acceptance and verification

- Loading states for the cart drawer use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- Manually verify direct cart creation with items, single and batch additions, and quantity updates reject Coming Soon products. Confirm blocked items can still be removed and ordinary/Pre-order items remain usable.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.

- At 320, 375 and 1440 px, and at 375 px with 200% text, verify every drawer line shows its full title and controls with no sideways scroll. With the keyboard, press + twice in a row, lower a quantity to 1, and remove lines until the cart is empty; focus must stay in the drawer on a sensible target.

## UI Page Used

- Product detail page and storefront header — cart drawer.
- Listing cards — quick add and quantity stepper (see SHOP-002); quick add does not open the drawer.

## Backend API Route Used

- `POST /store/carts`, `GET /store/carts/:id` and `POST /store/carts/:id/line-items` — Medusa cart creation, retrieval and item addition.
- `POST /store/carts/:id/line-items/:line_id`, `DELETE /store/carts/:id/line-items/:line_id` — update and remove cart items.
- `POST /api/cart/add` — purchase-form fallback that adds an item and returns to the product page.

## Related Files
- packages/ui-web/src/components/primitives/brand-logo/index.tsx
- apps/backend/src/workflows/hooks/product-availability.ts

- apps/public-web/src/lib/commerce/cart-actions.ts
- apps/public-web/src/lib/clients/medusa.ts
- apps/public-web/app/api/cart/add/route.ts
- apps/public-web/src/providers/CartProvider.tsx
- apps/public-web/src/components/cart-line.tsx
- apps/public-web/src/components/product-card-actions.tsx
- apps/public-web/tests/product-cart.test.mjs
- packages/ui-web/src/cart-drawer.test.jsx
- apps/backend/src/modules/card-catalog/service.ts
- apps/backend/src/modules/collection-sale/service.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
