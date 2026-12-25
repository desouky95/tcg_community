# AUTH-018: Manage member access

## Outcome and scope

Administrators can review member status and reputation in Collector Disk and restrict or restore member access.

## Requirements

- Show member information, status, reputation, and available actions to administrators. `admin` and `super_admin` roles have the same access.
- Administrator accounts (`admin`, `super_admin`) cannot be blocked; the block route returns 403 and the page hides the action for them.
- Keep the directory scrollable at phone widths in English and Arabic. Vertical swipes over rows scroll the page, and horizontal swipes reveal the rest of the table.
- Display empty and failure messages within the page width.
- Restricting or restoring a member opens a confirmation dialog naming the member. Only the confirm button calls the block route. Success and failure toasts are translated. The dialog stays open on failure.
- The page uses the shared `PageHeading`; the admin badge, phone and reputation use shared tokens, not raw colors or pixel font sizes.

## Acceptance and verification

- The Unblock member action uses a compact shared button. Verify at least 4.5:1 text contrast in light and dark, at rest and on hover.
- Verify member usernames meet 4.5:1 in light and dark.

- On a phone-width viewport in English and Arabic, scroll down over populated rows and swipe sideways to reveal the actions column.
- Verify that an empty directory and a failed directory request show readable messages without a horizontal swipe. The failure message is an alert.

## UI Page Used

- `apps/web` `/admin/users`

## Backend API Route Used

- `GET /api/v1/users`
- `POST /api/v1/admin/users/:id/block`

## Related Files

- `apps/web/src/pages/admin/AdminUsers.tsx`
- `packages/ui-web/src/components/primitives/data-table/index.tsx`
- `apps/api/start/routes/v1/users.routes.ts`
- `apps/api/start/routes/v1/admin.routes.ts`
- `apps/api/app/controllers/admin_controller.ts`
- `apps/api/app/middleware/admin_middleware.ts`
- `apps/web/src/pages/admin/AdminUsers.test.tsx`
- `packages/locale/src/locales/en/common.json`
- `packages/locale/src/locales/ar/common.json`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
