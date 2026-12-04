# 003 — Admin web push on new orders (Medusa Notification Module + FCM)

| Field | Value |
|---|---|
| Status | in review |
| Owner | Claude (in session, no Orca) |
| Worktree | main checkout |
| Branch | new-checkout (uncommitted) |
| Complexity | complex (external integration, customer PII in push) |
| Workflow | Claude spec + implementation in session (user: no Orca) |

## Objective

When an order is placed, every admin who turned on order alerts in the Medusa dashboard gets a browser push notification. Tapping it opens the order in the admin.

Decided by the user (2026-12-04): FCM through the Medusa Notification Module; a per-admin token registry; payload = order number, customer name, item count, total; no mobile app yet, so FCM **web push** to the Medusa admin in the browser (desktop or Android Chrome); `order.placed` only.

## Context

- Notification Module is configured in `apps/backend/medusa-config.ts` (providers `local` feed and `./src/modules/resend` email). Today it only loads when the email env vars are set.
- Pattern to reuse: `apps/backend/src/subscribers/order-email.ts` (subscriber → `sendNotificationsStep` workflow, idempotency key + `Modules.LOCKING`) and `apps/backend/src/modules/resend` (provider).
- Admin widgets: `apps/backend/src/admin/widgets/*`, SDK `apps/backend/src/admin/lib/client.tsx`.
- The admin is served by the backend at `/app` (same origin), so the service worker is served by a backend route.
- `NotificationModuleService.createNotifications` throws an aggregated error when a provider throws; failed rows are kept with status `failure`.

## Requirements

- Module `adminPush` with model `admin_push_device` (`user_id`, `token` unique among live rows), plus a migration.
- FCM notification provider `./src/modules/fcm` on channel `push`, using `firebase-admin` with a service account from `BACKEND_FCM_SERVICE_ACCOUNT`. Sends data-only messages (`title`, `body`, `url`) with high urgency.
- The Notification Module loads when email **or** FCM is configured. With email only, behaviour is unchanged.
- Admin API `/admin/push-devices`:
  - `GET` returns the Firebase web config (`BACKEND_FCM_WEB_CONFIG`, includes `vapidKey`), or `null`.
  - `POST {token}` registers or re-assigns the token to the signed-in admin (session/bearer only; `order:read` policy).
  - `DELETE {token}` removes the caller's own token.
- Public `GET /admin-push/sw`: the service worker script, `Service-Worker-Allowed: /app/`. Shows the notification; a click opens only same-origin `/app/` paths.
- Subscriber on `order.placed`: sends one notification per device of an existing admin user. Idempotent per order and device. Tokens FCM reports as dead are deleted.
- Widget on the orders list: "Order alerts on this device", with Turn on / Turn off and a refresh of the token on mount while on.

## Out of scope

- Native mobile app, iOS (no admin web app manifest), other events, per-admin preferences, tests (AGENTS.md).

## Acceptance criteria

- [ ] With FCM env unset, the backend boots and order emails behave as before.
- [ ] An admin turns on alerts in Chrome. Placing an order shows "New order #N" with the name, item count and total. Clicking it opens `/app/orders/:id`.
- [ ] A replayed `order.placed` for the same order sends no duplicate.
- [ ] A dead token is removed after one failed send.
- [ ] Deleted admin users get no pushes. Turn off removes the device.
- [ ] `pnpm --filter @tcg/medusa build` passes.

## Edge cases and risks

- Customer name and total pass through Google and show on lock screens (accepted by the user).
- A shared browser: whoever turned alerts on keeps receiving them until they turn them off. The next admin's mount refresh re-assigns the token to that admin.
- iOS Safari has no `PushManager` outside an installed web app, so the widget shows "not supported".

## Testing

Manual: set both env vars, run `pnpm --filter @tcg/medusa dev`, turn on alerts at `/app/orders`, place a storefront order.

## Progress

- Done: spec, implementation (see PRD NTF-009 Related Files), migration generated.
- Next: `db:migrate`, Firebase project + env vars, manual push test.
- Checks run: `pnpm --filter @tcg/medusa build` -> backend + admin pass; `medusa lint` -> no findings in new files; `fallow audit` -> no error-level findings in new files (verdict fail from task 002 files); runtime push not run (no Firebase credentials).

## Review findings

## QA findings

## Log

- 2026-12-04 — Claude — options settled with the user; implemented in session.
