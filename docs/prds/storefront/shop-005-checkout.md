# SHOP-005: Checkout

## Outcome and scope

A shopper submits delivery and payment details for a NextPull order.

## Requirements

- The storefront calls `POST /store/carts/:id/reviewed-completion`. Medusa compares the reviewed cart, customer, and payment provider while holding the completion lock. Verify the shopper must review again after another tab switches the provider at the same total.
- Before completing, `reviewed-completion` re-prices the cart's items (`refreshCartItemsWorkflow` with `force_refresh`), then compares the re-priced cart with the reviewed snapshot and answers HTTP 409 when they differ, before completion (a new total also drops the payment session). A price changed in Admin after the items were added therefore returns the shopper to review the new price, with no order placed. If re-pricing fails (for example the cart is already completed by a repeated click), completion still runs and returns the existing order or the conflict.
- When completion fails, the shopper sees whether an order exists. A 4xx rejection (stock, delivery, promotion limit, payment, Coming Soon) shows its reason and keeps checkout open; a stock rejection names the item. After a 409 that leaves no open cart, a 5xx or a lost response, the storefront reads `GET /store/carts/:id/reviewed-completion`: an existing order opens the confirmation. A 500 with no order says it was not placed. Only a lost or gateway response with no visible order, or a failed lookup, shows the "couldn’t confirm" message and locks the button until reload. A failure before completion is requested is reported as a retryable error. The storefront logs each completion failure with the cart ID, status and message. Medusa logs `Order not placed for cart …` with the customer ID, payment provider, error type, original message and stack, and logs changed carts, completions still in progress and orders it cannot return.
- Medusa creates the order before it reserves stock, so the completion `validate` hook first compares each stock-tracked cart line (added up per inventory item) with the unreserved stock of the cart's sales channel. A short cart is rejected with the item's name and no order is created. Variants that allow backorders or do not track stock are skipped. Two shoppers who pass this check together are still settled by Medusa's reservation, which undoes the losing order.
- `patches/@medusajs__workflow-engine-inmemory@2.22.1.patch` queues simultaneous saves of one workflow run. Without it a save conflict could stop Medusa before it undid a rejected order, which left a pending order with no reserved stock and no payment. Check the patch again on every Medusa upgrade.
- Payment authorization is the last step of completion, so `reviewed-completion` treats an order with a total above zero and no payment as not placed: `GET` returns `{ order: null }`, and `POST` answers HTTP 409 and logs `Order … has no payment` so staff can cancel it. The shopper never sees a confirmation for it.
- The `report-stuck-checkouts` job runs every 10 minutes. It logs an error for each order whose completion stopped at least 10 minutes ago without payment (for example a restart during checkout), and repeats until staff cancel the order. It changes nothing.

- Require a delivery phone number for guest and signed-in checkout. An older saved address without a phone must be completed before checkout can continue. Medusa rejects delivery orders without a phone at cart completion.
- After Medusa places a signed-in Next Pull order, save its delivery address if the customer does not already have a matching address. Guest orders do not add saved addresses.

- Checkout and its InstaPay instructions page redirect signed-in shoppers with unverified email to /verify-email. Guest checkout has no email verification.

- Show published legal links at review and confirmation. Draft links stay hidden. Version-aware contractual acceptance requires the backend work in `docs/legal/implementation/backend-requirements.md`.

- Referenced application configuration reads root `.env` names directly: `API_*`, `BACKEND_*`, `PUBLIC_WEB_* / NEXT_PUBLIC_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Before order creation and payment authorization, re-read the current Medusa product type for cart variants and reject carts containing `Coming Soon` products, including products whose type changed after cart addition. `Pre-order` products use the standard checkout and payment flow, with no deposits or deferred-payment system.

- Guide guests and signed-in shoppers through contact, delivery, payment, review, and confirmation; offer available saved addresses when accessible.
- Signed-in shoppers skip Contact: once the account is linked to the cart, checkout saves the account email on the cart and opens Delivery. If that fails, Contact stays open with Continue to delivery.
- Guest Contact opens with a Continue with Google button (`GoogleSignInButton`, AUTH-001) that signs in or creates the account and returns to `/checkout` with the same cart; below it the guest form continues. Guest Contact asks for email and phone, with no code. The phone fills the Delivery address phone. An optional Create an account checkbox reveals password and confirmation fields, with the terms and privacy links. The password stays in the browser until the order is placed. With the box ticked, the email and phone are checked as they are typed (and when the box is ticked) and again on continue; an email or phone an existing account uses shows an error on that field. The guest must change it, untick the box, or sign in.
- Show Contact, Delivery, Payment, and Review as a single accordion on `/checkout`. Keep one panel open and reflect it in the `step` query parameter. Shoppers can reopen completed steps. Editing contact, delivery, or payment requires reconfirming later steps.
- Medusa validates cart, shipping, totals and payment before order placement; show final charges before confirmation. Delivery options and prices come from Medusa. Checkout offers only eligible region providers and excludes any provider blocked by a cart product, except the region’s eligible fallback. When the cart blocks all providers, checkout offers only the eligible fallback. If no method remains, show “No payment method is available for these items” and disable checkout. InstaPay and Cash on delivery are offline providers for the Egypt / EGP region; both authorize at order placement and use Admin Capture and Refund as manual ledger actions after staff verify settlement or refund outside Medusa.
- Admins configure the fallback and per-product blocks on Medusa’s Payment settings page. Blocks apply across regions and have no effect on the enabled, eligible fallback for a cart’s region.
- Admins can limit a delivery method to exact payment providers per region on the same page (Delivery payment rules, stored in region metadata `shipping_payment_providers`). With such a method chosen, checkout offers only those providers (the fallback does not bypass the rule) and the Payment step shows a highlighted note, e.g. "Uber Scooter by customer accepts InstaPay only." With no providers ticked, the method allows all. The Delivery step marks a limited method with a highlighted tag ("Pay by InstaPay only"); when product blocks leave none of its providers, the option is greyed, not selectable, and tagged "Not available for the items in your cart". The Payment note is a tinted callout with an icon, linked to the payment choices for screen readers. A delivery method priced 0 shows "No charge at checkout" (free or paid to the driver). Admin locks delivery rules while saving and shows "Unsaved changes" until saved. Admin shows provider names (InstaPay, Cash on delivery, Manual payment), not IDs.
- Product payment blocks: an admin picks a provider and ticks products. Any cart containing a ticked product hides that provider at checkout, in every region, unless it is that region’s fallback.
- A promo code can limit payment methods (CAT-020, promotion metadata `allowed_payment_providers`). While it is on the cart, checkout offers only those methods, the fallback does not bypass it, and the Payment note names the code. After a promo change, checkout refreshes the methods and clears a chosen method that is no longer allowed. A code that would leave no method does not apply.
- Medusa rechecks current product blocks, delivery payment rules and promo payment limits at payment-session creation and cart completion, including sessions created before a product’s blocks changed.
- From the InstaPay option at the payment step, open a standalone Next Pull payment page on desktop in a separate tab. Show the active cart’s EGP total, a QR and copy action for the configured merchant link, and official app-store links. On phones and tablets, send the shopper directly to the configured link. Keep the original checkout open so the shopper can place the order after transferring and send the receipt with the order reference on WhatsApp.
- Recheck cart eligibility, payment settings, and the displayed total before showing payment instructions. If the amount changes after the shopper opens InstaPay, prompt them to contact support before paying again. Offer a manual copy option when clipboard access is unavailable.
- Use React Hook Form for stage-specific validation and accessible field errors; retain entered values during navigation and invalidate delivery and payment selections when the address changes.
- Handle unavailable carts and options, invalid details, changed totals, payment failures, and uncertain order completion without inviting duplicate orders.
- Link a signed-in shopper’s Medusa customer to the active cart before continuing checkout and before order completion; resolve customers only by the Adonis user mapping, never by matching an unverified email.
- Use the current Adonis session to distinguish guests from signed-in shoppers, even when a signed-out browser still sends a session cookie. Require the matching signed-in account for account-linked carts. The Adonis session lasts 7 days of inactivity (`apps/api/config/session.ts`); when it has expired on an account-linked cart, ask the shopper to sign back in and keep the cart cookie so the same cart resumes after sign-in. When a different signed-in account reaches checkout with that cart (the earlier session expired without sign-out), clear the storefront cart cookie and show that message in place of the checkout (the cart is then empty).
- When Medusa places the order, send one confirmation with an itemized receipt. Use the saved account language captured at checkout or English for guests.
- When a guest submits Contact, create or reuse the Adonis checkout guest and its Medusa guest customer for that email, store their link, and associate the email and Medusa customer with the cart. The email is unverified: guest identities have no storefront session or account access, and no order is ever attached to an account by email match. Adonis also sets an encrypted, httpOnly order-claim cookie (one day) holding the cart and email. After a reload, a cart already linked to a guest email reopens at Delivery. Guest Contact sends no email; it has no rate limit because the API has no limiter yet.
- When the guest ticked Create an account, the confirmation page creates it right after the order is placed. Only the browser holding the order-claim cookie can do this, within 60 minutes of the order. If creation fails (for example a server error), the confirmation shows a short password form to retry. Adonis creates an unverified user:
  - email from the order; full name from the delivery name
  - mobile from the delivery phone; if it is invalid or already used, the account is created without a mobile, which the shopper can add later in Profile
  - governorate when the province matches a known governorate
  - a temporary username such as `name_1a2b3c4d`, changeable in Profile
- Adonis then sends the signup verification link, links the Medusa account customer, moves only that order to it, signs the shopper in, and clears the claim. Earlier guest orders with the same email are not attached. An email that already has an account gets a Sign in prompt and nothing is created. If the order move fails after the user is created, the claim remembers the user and a retry completes the link without creating a second account. Anyone can register another person's email, the same squatting risk as signup.
- Require the storefront server’s checkout credential and the reviewed customer ID before Medusa completes any cart. Verify the matching Adonis session before authorizing an account-linked cart. For a guest cart, Medusa also requires proof for the current cart, guest customer, and contact email.
- Bootstrap Adonis CSRF cookies through the same storefront endpoint that receives checkout POSTs. Forward the browser’s `X-XSRF-TOKEN` header and Adonis session cookies for Shield validation. Treat upstream redirects as checkout errors. Guest checkout supports host-only cookies. Across storefront and API subdomains, signed-in checkout uses the shared Adonis session cookie domain.
- The order summary has a Promo code field until the order is placed. On phones the summary card (collapsed, showing the total) and the promo field sit above the checkout steps; on desktop the summary stays in view while scrolling, with the promo field just above the totals. While no code is applied, the Payment step shows a "Have a promo code?" link that scrolls to the summary’s promo field and focuses it. Long item lists scroll inside the summary (at most 40% of the screen height), so the promo field and totals stay visible. Each line shows unit price × quantity (store carts don’t return `items.total` by default). Codes match case-insensitively (`summer` applies `SUMMER`), and only one code can be on a cart: applying another replaces it, and Remove takes it off. The discount row shows the code, e.g. "Discount (SUMMER)". Automatic promotions still apply and are not shown as a code. An unknown code shows "This code isn’t valid."; a code that exists but does not apply (draft, expired, or rules unmet) shows "This code doesn’t apply to your cart." and leaves any previous code in place. After a promo change, the chosen payment method is prepared again for the new total.
- Promo codes are applied only through `POST`/`DELETE /store/carts/:id/promo-code`, which requires the storefront checkout credential. The storefront forwards the shopper’s IP (`x-next-pull-client-ip`, from `x-forwarded-for`). Attempts are limited to 10 per 15 minutes per IP and per cart (429, "Too many attempts. Try again in 15 minutes."). The counters use Medusa's cache module, which is Redis when `REDIS_URL` is set and per-process memory otherwise. Medusa's own `POST /store/carts/:id/promotions` and `promo_codes` on cart create/update are rejected.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.
- The order summary's Subtotal is the items-only amount (`item_subtotal`), so Subtotal, Delivery, Tax and Discount add up to Total; Medusa's `subtotal` also counts shipping.

## Acceptance and verification

- Put the last unit of an item in two carts, complete the first, then complete the second. Verify the second shopper is told which item is unavailable and that Medusa Admin shows no second order.

- Check out with an item that sold out after it was added and verify the message names it and no order exists. Check out with a product that has no shipping profile and verify the delivery message. Stop Medusa before placing an order and verify a retryable error; drop the response after Medusa places the order and verify the confirmation opens and only one order exists.
- Loading states for checkout and InstaPay payment details use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- Review shows the selected delivery and payment methods. After placing an order, verify the available reference, contact email, recipient, delivery address and phone, and payment-specific instructions. The order summary lists purchased items, variants, quantities, line totals, and the subtotal, delivery, tax, discount when applied, and grand total. On mobile, expand the order summary to see the breakdown. InstaPay opens WhatsApp with a payment-proof message, and cash on delivery explains when payment is due.

- In dev Compose, place a guest test order and inspect the order confirmation in Mailpit at `http://localhost:8025`. Medusa registers the order email provider through its `options.channels` setting. The order confirmation includes the selected variants, shipping method and delivery address when present. Verify the `[DEV]` subject and localhost storefront links.
- Try submitting delivery with a blank phone and with an older saved address without one. Enter a phone, place the order, and confirm the address appears in Account. Repeat with the same address and differently formatted phone, then with a distinct address. The matching address is saved once.

- Manually add a normal product, change its Medusa type to Coming Soon, and confirm cart completion is rejected without an order or payment authorization. Remove the item and retry. Verify Pre-order checkout with configured stock/backorders.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Verify single-product and mixed-cart blocks, fallback immunity, disabled or ineligible fallback, and no-method checkout. Verify a stale blocked session is rejected before order placement and admin settings persist after reload.
- Tick only InstaPay for a delivery method in Payment settings, choose it at checkout, and verify only InstaPay shows with the highlighted note; pick another method and verify all providers return. Verify a COD session started before switching is rejected at completion.
- Verify all three payment methods in Egypt / EGP, hide InstaPay until both settings are valid, hide the offline providers outside Egypt / EGP, and check transfer/COD instructions. Verify Admin Capture and Refund ledger changes after offline settlement.
- For an eligible cart, open the payment link on desktop and verify the QR and copy action use the same configured URL, the app-store links work, and the checkout tab retains its progress. Verify direct handoff on a phone, manual copy when clipboard access is denied, and recovery when settings or a valid cart are missing or the total changes.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- On desktop and mobile, verify that opening an available panel updates `?step=contact|delivery|payment|review` on the same page, browser Back and Forward restore available panels, and entered values persist during navigation. Verify that a fresh link or refresh requesting a locked step opens Contact, except a verified guest cart, which opens Delivery, and that editing a completed step locks subsequent panels until reconfirmed.
- Verify integration with the owning service and its persisted state.
- With production CSRF protection enabled, verify that a signed-in shopper can pass Contact and submit an order, a guest can continue, and an invalid CSRF token produces a customer-link failure.
- As a guest, use Continue with Google in Contact and verify it returns to `/checkout` signed in with the same cart.
- In a clean guest browser and a browser with a leftover signed-out session cookie, verify that Contact requires email and phone, sends no email, opens Delivery with the phone filled in, and that a reload reopens Delivery. Verify that checkout fails cleanly if linking fails.
- Signed in, open `/checkout` and verify it lands on Delivery with the account email in Review and on the confirmation.
- As a guest, tick Create an account in Contact, enter a password, and place an order. Verify the confirmation shows Account created. Verify the user is signed in and unverified, the verification email arrives, and the order appears under Account orders while earlier guest orders for that email do not. Verify that with the box ticked, an email or phone already used by an account shows an error on that field while typing or on ticking, clears when changed or unticked, and blocks Contact, while unticking lets the same details continue. Verify that an existing email at order time gets Sign in, a taken or invalid delivery phone still creates the account with no mobile, and that no account can be created after 60 minutes, from another browser, or twice.
- Verify that direct Medusa cart completion without the storefront credential is rejected for both guest and account carts. Verify that a guest proof for another cart or email is rejected, and that a correctly verified guest cart can complete. Expire the session for an account-linked cart and check that checkout asks the shopper to sign back in and that the same cart resumes after signing in. Then sign in as a different account in that browser and verify checkout reports the cart was cleared and the cart page is empty. Verify that signed-in orders appear under the linked account.
- Verify that the confirmation receipt matches the order's items, quantities, adjustments, and total. Replay `order.placed` and verify only one email is sent.
- Apply a valid code in lower case and verify the discount and "Discount (CODE)". Apply a second code and verify it replaces the first; remove it and verify the original total. Verify that unknown, draft, and unmet-rule codes show their messages and keep the previous code. Apply a code after choosing a payment method, then place the order. Make 11 attempts within 15 minutes and verify the 11th is refused. Verify that direct calls to `/store/carts/:id/promotions` and to the promo-code route without the storefront credential are rejected.

## UI Page Used

- Medusa Admin → Payment settings (`/app/payment-settings`) manages regional fallback, delivery payment rules and product blocks.
- apps/public-web/app/(shared-layout)/checkout/page.tsx
- apps/public-web/app/checkout/instapay/page.tsx
- apps/backend/src/admin/routes/payment-settings/page.tsx

## Backend API Route Used

- `GET /store/carts/:id/payment-providers` returns eligible providers for the current cart, InstaPay instructions when eligible, `shipping_rule` (the limiting delivery method name) or null, `promotion_rule` (the limiting promo code) or null, and `shipping_rules` (shipping option ID → providers this cart may use with it).
- `POST /store/payment-collections/:id/payment-sessions` checks the requested provider against the cart’s current restrictions.
- `GET /admin/payment-settings` lists regional settings and enabled providers. `POST /admin/payment-settings` saves the fallback, InstaPay instructions and `shipping_payment_providers` (shipping option ID → allowed provider IDs).
- `POST /admin/payment-settings/blocklist` adds or removes a provider block on a product.
- `POST /store/carts/:id/promo-code` (`{ code }`) and `DELETE /store/carts/:id/promo-code` — storefront credential only; case-insensitive single-code apply/remove with rate limit. Returns 400 invalid, 422 not applicable (including a code whose payment limit leaves no method), 429 rate-limited.
- `POST /store/carts/:id/reviewed-completion` completes storefront orders after checking the reviewed snapshot. The existing Medusa `POST /store/carts/:id/complete` endpoint remains restricted to the storefront server credential.
- `GET /store/carts/:id/reviewed-completion` is read-only and returns `{ order }` (reference and payment provider, or null when there is none or it is unfinished) for the cart. It requires the storefront credential and the cart's customer ID.

- Medusa Store API: cart retrieval and update, shipping options and calculation, and shipping method selection.
- GET /store/payment-instructions?region_id=… — returns valid InstaPay URL and WhatsApp number for Egypt / EGP only.
- `GET /api/commerce/customer` bootstraps Adonis CSRF cookies through the storefront.
- `POST /api/commerce/customer` — checks the session, links signed-in shoppers, and proxies guest contact (`?guest=contact`, cart from the storefront cart cookie) and post-order account creation (`?guest=account`).
- `POST /api/v1/auth/commerce/guest/contact` — links the guest identity to the cart and sets the order-claim cookie. With `create_account: true` it first returns 422 field errors (`email`, `phone`) when an account already uses that email or phone.
- `GET /api/v1/auth/commerce/guest/availability?email=&phone=` — read-only live check for the Contact step; returns `{ data: { conflicts: [{ field, message }] } }`.
- `POST /api/v1/auth/commerce/guest/account` — creates an unverified account from the claimed order, moves that order to it and signs in.
- `POST /store/community/order-claim` — service-key bridge: reads a recent guest order by cart and email, or moves it to the matching account customer.
- GET /api/v1/auth/me — resolves the current session when linking a customer or completing an account-linked cart.
- `POST /api/v1/auth/commerce/customer` — validates the session and CSRF token and links the account to the Medusa customer and cart.
- GET /api/v1/account/commerce/addresses — optional saved addresses.

## Related Files
- packages/ui-web/src/components/primitives/brand-logo/index.tsx
- apps/public-web/src/components/GoogleSignInButton.tsx
- apps/backend/src/subscribers/order-address.ts
- apps/api/config/session.ts

- `apps/public-web/proxy.ts` applies the storefront verification redirect.
- `packages/emails/src/account.tsx` supplies the signup verification-link template for accounts created after an order, and `packages/emails/src/orders.tsx` supplies the order confirmation and receipt.
- `apps/api/app/services/verification_mail_service.ts` sends the signup verification email. `apps/backend/src/subscribers/order-email.ts` sends the order confirmation through the Medusa Notification Module.
- `apps/public-web/public/brand/next-pull-email-logo-white.png` serves the logo used by transactional emails.
- apps/backend/src/workflows/hooks/product-availability.ts

- apps/public-web/app/(shared-layout)/checkout/checkout.tsx
- apps/public-web/app/(shared-layout)/checkout/checkout-confirmation.tsx
- apps/public-web/app/(shared-layout)/checkout/guest-account-form.tsx
- apps/backend/src/api/store/community/order-claim/route.ts
- apps/api/app/validators/user.ts
- docs/tasks/002-checkout-friction.md
- apps/public-web/public/checkout/order-placed.jpg
- apps/public-web/app/(shared-layout)/checkout/use-checkout.ts
- apps/public-web/app/(shared-layout)/checkout/checkout-bindings.ts
- apps/public-web/app/checkout/instapay/payment-link.tsx
- packages/ui-web/src/components/patterns/checkout/index.tsx
- apps/public-web/src/lib/commerce/checkout-actions.ts
- apps/public-web/src/lib/commerce/cart-customer.server.ts
- apps/public-web/src/lib/clients/adonis.server.ts
- apps/backend/src/modules/offline-payment/service.ts
- apps/backend/medusa-config.ts
- apps/backend/src/api/middlewares.ts
- apps/backend/src/lib/offline-payment-settings.ts
- apps/backend/src/lib/cart-payment-providers.ts
- apps/backend/src/api/cart-payment-session.ts
- apps/backend/src/api/store/carts/[id]/payment-providers/route.ts
- apps/backend/src/api/admin/payment-settings/blocklist/route.ts
- apps/backend/src/admin/routes/payment-settings/product-blocklist.tsx
- docs/tasks/008-product-payment-provider-blocklist.md
- apps/backend/src/api/admin/payment-settings/route.ts
- apps/backend/src/api/store/payment-instructions/route.ts
- apps/backend/src/admin/routes/payment-settings/page.tsx
- apps/backend/src/admin/routes/payment-settings/delivery-payment-rules.tsx
- apps/backend/src/admin/routes/payment-settings/provider-label.ts
- apps/backend/src/scripts/seed-dev-checkout-options.ts
- apps/public-web/src/lib/commerce/checkout-review.ts
- apps/public-web/src/lib/clients/medusa.ts
- apps/public-web/app/api/commerce/customer/route.ts
- apps/api/app/controllers/commerce_controller.ts
- apps/api/app/services/commerce_customer_service.ts
- apps/api/app/services/checkout_guest_service.ts
- apps/api/app/services/identity_service.ts
- apps/api/app/models/checkout_guest.ts
- apps/api/app/validators/checkout_guest.ts
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/database/migrations/1793000000000_create_checkout_guests.ts
- apps/api/database/migrations/1793100000000_add_checkout_otp_recovery.ts
- apps/api/database/migrations/1793300000000_make_user_mobile_optional.ts
- apps/public-web/src/lib/clients/adonis.ts
- apps/public-web/src/lib/commerce/cart-customer.server.ts
- apps/backend/src/lib/guest-checkout-proof.ts
- apps/backend/src/api/checkout-authorization.ts
- apps/backend/src/api/store/carts/[id]/reviewed-completion/route.ts
- patches/@medusajs__workflow-engine-inmemory@2.22.1.patch
- apps/backend/src/lib/order-placed.ts
- apps/backend/src/jobs/report-stuck-checkouts.ts
- apps/backend/integration-tests/http/checkout-stock.spec.ts
- packages/api-contracts/src/checkout-review.cjs
- apps/backend/src/api/promo-code-guard.ts
- apps/backend/src/api/store/carts/[id]/promo-code/route.ts
- apps/backend/src/api/store/carts/[id]/promo-code/validators.ts
- apps/public-web/src/lib/commerce/checkout-actions.ts
- apps/public-web/app/(shared-layout)/checkout/use-promo-code.ts
- apps/backend/src/admin/widgets/promotion-payment-providers.tsx
- packages/ui-web/src/components/patterns/checkout/index.tsx
- apps/backend/src/api/middlewares.ts
- apps/backend/integration-tests/http/checkout-authorization.spec.ts
- .env.example
- apps/api/app/validators/commerce_customer.ts
- apps/backend/src/api/store/community/customer-link/route.ts
- apps/public-web/src/providers/CartProvider.tsx
- apps/public-web/tests/checkout.test.mjs
- packages/ui-web/src/checkout-form.test.jsx

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
