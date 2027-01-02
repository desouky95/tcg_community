# NTF-010: Send marketing broadcasts


## Outcome and scope

Admins write a marketing email in the Medusa Admin and send it to selected customers who have not opted out. Delivery uses Resend Broadcasts. Scheduling, customer-group targeting, and in-admin open or click reports are out of scope.

## Requirements

- Every customer with an email can be selected until they opt out, which sets their `marketing_email` metadata to `false`. Linked accounts choose in their account preferences (AUTH-014). An admin can switch it off for a guest.
- The unsubscribe link in a broadcast opens Resend's page for that recipient. In tests and previews it opens the storefront and changes nothing.
- Resend reports an unsubscribe to `POST /hooks/resend` (`contact.updated`, signature checked with `BACKEND_RESEND_WEBHOOK_SECRET`). It turns off the account preference with the same email, then every Medusa customer with that email. A failure answers 5xx so Resend delivers it again.
- An opt-out on any customer record with the same email wins. Each email address gets one message. The list is checked again when delivery starts.
- Only the subject and headline are required. Inbox preview, intro, button, main image, promo code, message, and products are optional, and an empty one leaves no gap. A promo code alone is a valid email.
- The promo code must be an active, non-automatic Medusa promotion whose campaign has not ended. Products must be published. Both are checked at preview, test, and send time.
- Messages are in English or Arabic, chosen per broadcast.
- Tests go to one address through the Notification Module with a `[TEST]` subject.
- Sending needs confirmation of the recipient count. A changed count is refused. A broadcast is sent once: a repeat request is refused, and a retry never resends one that Resend already accepted.
- A failed broadcast shows the reason and can be retried. It can be edited until Resend holds it. A send with no progress for an hour can be retried.
- Contacts are added without writing their unsubscribed state, so Resend keeps skipping people who unsubscribed.
- Broadcast routes need a session or bearer admin user with `customer` read or update permission. API keys are rejected.
- The broadcast list opens by keyboard through the subject link, and every picker checkbox names its customer or product.
- Hints and the reason a draft cannot be saved appear under their field and are linked to it for screen readers.
- Once a broadcast can no longer be edited, View customers lists who was chosen. It does not mark who was skipped.
- A broadcast takes at most 1,000 customers. Above that, the picker offers "Select first 1000 of N" instead of "Select all N".
- When development uses Mailpit, tests work and real sends are refused.

## Acceptance and verification

- At `/app/broadcasts`, create a promo-only broadcast, send a test, then send it. The list shows `Sent` with the recipient count.
- A customer who never chose is in the picker. A customer who opted out is missing from it and receives nothing.
- Unsubscribing from a real broadcast turns the account preference off and removes the customer from the picker.
- Turning the preference off in the storefront account removes the customer from the picker.
- An expired promo code or unpublished product blocks the preview and the send with a clear message.
- Open a sent broadcast and view its customers.
- Open a broadcast and choose customers with the keyboard only. A screen reader reads each checkbox with its email or product name.

Verified on 2027-01-01 against an isolated database and a stand-in Resend server: opt-in filtering, promo-only preview, test, changed count, double send, retry after a rate limit, and the admin pages. Not verified: the live Resend API, real inboxes, and the storefront account form in a browser.

## UI Page Used
- Medusa Admin `/app/broadcasts` and `/app/broadcasts/:id`
- Medusa Admin customer page, widget "Marketing email"
- Storefront `/account` and Collector Disk `/settings` (email preference)

## Backend API Route Used
- Medusa Admin `GET` and `POST /admin/broadcasts`
- Medusa Admin `GET`, `POST`, and `DELETE /admin/broadcasts/:id`
- Medusa Admin `POST /admin/broadcasts/:id/test` and `POST /admin/broadcasts/:id/send`
- Medusa Admin `POST /admin/broadcast-preview`
- Medusa Admin `GET /admin/broadcast-recipients`
- `POST /store/community/customer-link` (service-only) accepts `marketing_email`
- Medusa `POST /hooks/resend` (Resend signature)
- Adonis `POST /api/v1/internal/marketing-opt-outs` (service-only)

## Related Files
- `packages/emails/src/broadcast.tsx`
- `apps/public-web/public/brand/next-pull-email-torn-edge.png`
- `apps/backend/src/modules/broadcast/` holds the `broadcast` model, service, and migration.
- `apps/backend/src/lib/broadcast.ts` resolves recipients and renders content.
- `apps/backend/src/lib/resend-broadcast.ts` talks to Resend.
- `apps/backend/src/workflows/broadcasts.ts`
- `apps/backend/src/subscribers/broadcast-send.ts`
- `apps/backend/src/workflows/marketing-opt-out.ts`
- `apps/backend/src/api/hooks/resend/route.ts`
- `apps/backend/src/api/admin/broadcasts/`, `broadcast-preview/`, and `broadcast-recipients/`
- `apps/backend/src/api/middlewares.ts`
- `apps/backend/src/api/store/community/customer-link/route.ts`
- `apps/backend/src/admin/routes/broadcasts/`
- `apps/backend/src/admin/widgets/customer-marketing.tsx`
- `apps/backend/medusa-config.ts`
- `apps/api/app/services/commerce_customer_service.ts`
- `apps/api/app/controllers/identity_controller.ts`
- `apps/api/app/middleware/medusa_service_middleware.ts`
- `apps/api/app/validators/identity.ts`
- `apps/api/start/routes/v1/commerce-catalog.routes.ts`
- `apps/api/start/kernel.ts`
- `apps/api/config/shield.ts`
- `.env.example`

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
