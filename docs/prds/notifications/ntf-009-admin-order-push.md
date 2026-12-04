# NTF-009: Admin order push alerts


## Outcome and scope

Admins who turn on order alerts in the Medusa Admin get a browser push notification for every placed order. Tapping it opens the order in the admin. Delivery is FCM web push through the Medusa Notification Module, on desktop browsers and Android Chrome. Native mobile apps, iOS, and events other than `order.placed` are out of scope.

## Requirements

- An admin turns alerts on or off per browser from the orders list. Registration needs a session or bearer admin user with `order:read`. API keys are rejected.
- One live row per FCM token. Registering a known token moves it to the signed-in admin. An admin can delete only their own tokens.
- On `order.placed`, send one notification per device that belongs to an existing admin user. The notification shows `New order #<number>` and `<shipping name> · <n> items · <total>`, and links to `/app/orders/:id`.
- Each order and device has one idempotency key, so replayed events don't send a duplicate. Delete tokens FCM reports as unregistered or invalid.
- With FCM env unset, the subscriber does nothing and order emails are unchanged. The Notification Module loads when email or FCM is configured.
- The service worker opens only same-origin `/app/` paths.

## Acceptance and verification

- Set `BACKEND_FCM_SERVICE_ACCOUNT` and `BACKEND_FCM_WEB_CONFIG`, then turn on alerts at `/app/orders` in Chrome. Placing a storefront order shows the push, and clicking it opens the order.
- Replaying `order.placed` sends nothing new. A revoked browser subscription removes its device row after one send.
- A deleted admin's devices receive nothing. "Turn off" removes the device and its push subscription.
- `pnpm --filter @tcg/medusa build` passes.

## UI Page Used
- Medusa Admin orders list (`/app/orders`), widget "Order alerts".

## Backend API Route Used
- Medusa Admin `GET /admin/push-devices` returns the Firebase web config, or `null`.
- Medusa Admin `POST /admin/push-devices` `{ token }` registers this browser.
- Medusa Admin `DELETE /admin/push-devices` `{ token }` removes this browser.
- Public `GET /admin-push/sw` serves the service worker (`Service-Worker-Allowed: /app/`).

## Related Files
- `apps/backend/src/modules/admin-push/` holds the `admin_push_device` model, service, and migration.
- `apps/backend/src/modules/fcm/` is the FCM notification provider (channel `push`).
- `apps/backend/src/workflows/admin-push.ts` registers, deletes, and sends.
- `apps/backend/src/subscribers/admin-order-push.ts` handles `order.placed`.
- `apps/backend/src/api/admin/push-devices/route.ts`, `validators.ts`, and `apps/backend/src/api/middlewares.ts`.
- `apps/backend/src/api/admin-push/sw/route.ts`
- `apps/backend/src/admin/widgets/order-alerts.tsx`
- `apps/backend/medusa-config.ts`, `.env.example`
- `docs/tasks/003-admin-order-push.md`

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
