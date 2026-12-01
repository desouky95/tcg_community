# PLAT-009: Export Medusa products

## Outcome and scope

Medusa admins export products to CSV and receive the download link in the admin notification feed.

## Requirements

- Use Medusa's built-in product export workflow and configured file provider.
- Preserve the default local notification provider for the `feed` channel when configuring the custom email provider.
- Keep Resend or development Mailpit delivery on the `email` channel.
- Without email configuration, retain Medusa's default feed provider.

## Acceptance and verification

- With development Mailpit enabled, export products from Medusa Admin and download the CSV from the resulting notification.
- With production email configured, export completes without a missing `feed` notification provider error.
- Without email configured, the default admin feed remains available.
- Order emails continue using the configured email provider.
- Logs identified `export-products:send-notifications:invoke` failing because the custom email configuration omitted the `feed` provider. Full export and email delivery remain manual verification steps.

## UI Page Used

- Medusa Admin: `/app/products` and `/app/products/export`
- Medusa Admin notification feed

## Backend API Route Used

- `POST /admin/products/export`
- `GET /admin/notifications`

## Related Files

- `apps/backend/medusa-config.ts`
- `apps/backend/src/modules/resend/index.ts`
- `apps/backend/src/modules/resend/service.ts`
- `infra/compose.dev.yaml`

## After Implementation

- Update this PRD's UI page, API route, and related-files entries to match the implementation.
