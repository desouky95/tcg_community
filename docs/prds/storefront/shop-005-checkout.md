# SHOP-005: Checkout

## Outcome and scope

A shopper submits delivery and payment details for a NextPull order.

## Requirements

- Require a delivery phone number for guest and signed-in checkout. An older saved address without a phone must be completed before checkout can continue. Medusa rejects delivery orders without a phone at cart completion.
- After Medusa places a signed-in Next Pull order, save its delivery address if the customer does not already have a matching address. Guest orders do not add saved addresses.

- Checkout and its InstaPay instructions page redirect signed-in shoppers with unverified email to /verify-email. Guest checkout retains its separate verification flow.

- Show published legal links at review and confirmation. Draft links stay hidden. Version-aware contractual acceptance requires the backend work in `docs/legal/implementation/backend-requirements.md`.

- Referenced application configuration reads root `.env` names directly: `API_*`, `BACKEND_*`, `PUBLIC_WEB_* / NEXT_PUBLIC_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Before order creation and payment authorization, re-read the current Medusa product type for cart variants and reject carts containing `Coming Soon` products, including products whose type changed after cart addition. `Pre-order` products use the standard checkout and payment flow, with no deposits or deferred-payment system.

- Guide guests and signed-in shoppers through contact, delivery, payment, review, and confirmation; offer available saved addresses and account email when accessible.
- Show Contact, Delivery, Payment, and Review as a single accordion on `/checkout`. Keep one panel open and reflect it in the `step` query parameter. Shoppers can reopen completed steps. Editing contact, delivery, or payment requires reconfirming later steps.
- Medusa validates cart, shipping, totals and payment before order placement; show final charges before confirmation. Delivery options and prices come from Medusa. The system Manual provider remains available. InstaPay and Cash on delivery are offline providers for the Egypt / EGP region; both authorize at order placement and use Admin Capture and Refund as manual ledger actions after staff verify settlement or refund outside Medusa.
- From the InstaPay option at the payment step, open a standalone Next Pull payment page on desktop in a separate tab. Show the active cart’s EGP total, a QR and copy action for the configured merchant link, and official app-store links. On phones and tablets, send the shopper directly to the configured link. Keep the original checkout open so the shopper can place the order after transferring and send the receipt with the order reference on WhatsApp.
- Recheck cart eligibility, payment settings, and the displayed total before showing payment instructions. If the amount changes after the shopper opens InstaPay, prompt them to contact support before paying again. Offer a manual copy option when clipboard access is unavailable.
- Use React Hook Form for stage-specific validation and accessible field errors; retain entered values during navigation and invalidate delivery and payment selections when the address changes.
- Handle unavailable carts and options, invalid details, changed totals, payment failures, and uncertain order completion without inviting duplicate orders.
- Link a signed-in shopper’s Medusa customer to the active cart before continuing checkout and before order completion; resolve customers only by the Adonis user mapping, never by matching an unverified email.
- Use the current Adonis session to distinguish guests from signed-in shoppers, even when a signed-out browser still sends a session cookie. Require the matching signed-in account for account-linked carts. Signed-in shoppers continue without a checkout email code.
- In Contact, email a six-digit code in English using the branded React Email template via Adonis Mail and Resend. Bind the code to the normalized email and current cart. Enforce a ten-minute expiry, five attempts, a 60-second resend cooldown per address and cart, and a shared budget of 30 sends per rolling minute. Count failed delivery attempts toward the budget and invalidate their codes.
- When Medusa places the order, send one confirmation with an itemized receipt. Use the saved account language captured at checkout or English for guests.
- After a guest verifies the code, create or reuse the Adonis checkout guest and its Medusa guest customer, store their link, and associate the verified email and Medusa customer with the cart. Guest identities have no storefront session or account access, including when their checkout email matches a registered account. After a reload, a cart already verified for a guest email reopens at Delivery without a new code; changing the email needs a new code. Persist the verified guest identity before calling Medusa so retries after a timeout reuse the same identity. Retry linking with the same code until it expires or a replacement is issued.
- Require the storefront server’s checkout credential and the reviewed customer ID before Medusa completes any cart. Verify the matching Adonis session before authorizing an account-linked cart. For a guest cart, Medusa also requires proof for the current cart, guest customer, and verified email.
- Bootstrap Adonis CSRF cookies through the same storefront endpoint that receives checkout POSTs. Forward the browser’s `X-XSRF-TOKEN` header and Adonis session cookies for Shield validation. Treat upstream redirects as checkout errors. Guest checkout supports host-only cookies. Across storefront and API subdomains, signed-in checkout uses the shared Adonis session cookie domain.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.

## Acceptance and verification

- Review shows the selected delivery and payment methods. After placing an order, verify the available reference, contact email, recipient, delivery address and phone, and payment-specific instructions. The order summary lists purchased items, variants, quantities, line totals, and the subtotal, delivery, tax, discount when applied, and grand total. On mobile, expand the order summary to see the breakdown. InstaPay opens WhatsApp with a payment-proof message, and cash on delivery explains when payment is due.

- In dev Compose, request a guest checkout code and place a test order. Inspect both messages in Mailpit at `http://localhost:8025`. Medusa registers the order email provider through its `options.channels` setting. The order confirmation includes the selected variants, shipping method and delivery address when present. Verify the `[DEV]` subject and localhost storefront links.
- Try submitting delivery with a blank phone and with an older saved address without one. Enter a phone, place the order, and confirm the address appears in Account. Repeat with the same address and differently formatted phone, then with a distinct address. The matching address is saved once.

- Manually add a normal product, change its Medusa type to Coming Soon, and confirm cart completion is rejected without an order or payment authorization. Remove the item and retry. Verify Pre-order checkout with configured stock/backorders.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Verify all three payment methods in Egypt / EGP, hide InstaPay until both settings are valid, hide the offline providers outside Egypt / EGP, and check transfer/COD instructions. Verify Admin Capture and Refund ledger changes after offline settlement.
- For an eligible cart, open the payment link on desktop and verify the QR and copy action use the same configured URL, the app-store links work, and the checkout tab retains its progress. Verify direct handoff on a phone, manual copy when clipboard access is denied, and recovery when settings or a valid cart are missing or the total changes.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- On desktop and mobile, verify that opening an available panel updates `?step=contact|delivery|payment|review` on the same page, browser Back and Forward restore available panels, and entered values persist during navigation. Verify that a fresh link or refresh requesting a locked step opens Contact, except a verified guest cart, which opens Delivery, and that editing a completed step locks subsequent panels until reconfirmed.
- Verify integration with the owning service and its persisted state.
- With production CSRF protection enabled, verify that a signed-in shopper can pass Contact and submit an order, a guest can continue, and an invalid CSRF token produces a customer-link failure.
- In a clean guest browser and a browser with a leftover signed-out session cookie, verify that Contact sends a code and opens Delivery after verification. Check invalid and expired codes, the attempt limit, resend cooldown, and cart binding. Verify a guest, reload checkout, and confirm it opens Delivery without sending a code or hitting the resend cooldown; return to Contact, change the email and confirm a code is required. Verify no guest identity is created before confirmation, subsequent verified checkouts reuse the linked records, and checkout fails cleanly if email delivery or linking fails.
- Verify that direct Medusa cart completion without the storefront credential is rejected for both guest and account carts. Verify that a guest proof for another cart or email is rejected, and that a correctly verified guest cart can complete. Expire the session for an account-linked cart and check that checkout asks the shopper to sign back in. Verify that signed-in orders appear under the linked account.
- Verify that the confirmation receipt matches the order's items, quantities, adjustments, and total. Replay `order.placed` and verify only one email is sent.

## UI Page Used

- apps/public-web/app/(shared-layout)/checkout/page.tsx
- apps/public-web/app/checkout/instapay/page.tsx
- apps/backend/src/admin/routes/payment-settings/page.tsx

## Backend API Route Used
- `POST /store/carts/:id/complete` — requires the storefront checkout credential and the reviewed cart customer, then validates guest verification and current product availability before placing an order.

- Medusa Store API: cart retrieval and update, shipping options and calculation, shipping method selection, payment provider and session, and cart completion.
- GET /store/payment-instructions?region_id=… — returns valid InstaPay URL and WhatsApp number for Egypt / EGP only.
- GET /admin/payment-settings and POST /admin/payment-settings — authenticated Admin settings for Egypt / EGP region metadata.
- `GET /api/commerce/customer` bootstraps Adonis CSRF cookies through the storefront.
- `POST /api/commerce/customer` — checks the session, links signed-in shoppers, and proxies guest code requests using `?guest=request` and `?guest=verify`. The cart comes from the storefront cart cookie.
- `POST /api/v1/auth/commerce/guest/request` and `POST /api/v1/auth/commerce/guest/verify` — issue and verify cart-bound email codes and link confirmed guest identities.
- GET /api/v1/auth/me — resolves the current session when linking a customer or completing an account-linked cart.
- `POST /api/v1/auth/commerce/customer` — validates the session and CSRF token and links the account to the Medusa customer and cart.
- GET /api/v1/account/commerce/addresses — optional saved addresses.

## Related Files
- apps/backend/src/subscribers/order-address.ts

- `apps/public-web/proxy.ts` applies the storefront verification redirect.
- `packages/emails/src/account.tsx` supplies the verification-code template, and `packages/emails/src/orders.tsx` supplies the order confirmation and receipt.
- `apps/api/app/services/verification_mail_service.ts` sends the verification email. `apps/backend/src/subscribers/order-email.ts` sends the order confirmation through the Medusa Notification Module.
- `apps/public-web/public/brand/next-pull-email-logo-white.png` serves the logo used by transactional emails.
- apps/backend/src/workflows/hooks/product-availability.ts

- apps/public-web/app/(shared-layout)/checkout/checkout.tsx
- apps/public-web/app/(shared-layout)/checkout/checkout-confirmation.tsx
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
- apps/backend/src/api/admin/payment-settings/route.ts
- apps/backend/src/api/store/payment-instructions/route.ts
- apps/backend/src/admin/routes/payment-settings/page.tsx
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
- apps/public-web/src/lib/clients/adonis.ts
- apps/public-web/src/lib/commerce/cart-customer.server.ts
- apps/backend/src/lib/guest-checkout-proof.ts
- apps/backend/src/api/checkout-authorization.ts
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
