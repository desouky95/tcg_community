# PLAT-011: View Collector Disk admin overview

## Outcome and scope

Administrators can review member, published checklist, and parent category counts and open the related management pages.

## Requirements

- Show loading, successful count, and failure states independently for each area.
- Count only published checklists. Use the parent-category total from pagination metadata when available.
- Display an unavailable message for failed counts. An empty successful result displays zero.
- The admin shell keeps the collapsed desktop sidebar `inert`, so hidden links take no focus. The desktop toggle has its own label and controls the desktop sidebar. Closing the mobile menu returns focus to the mobile menu button. The theme icon follows system theme changes. Scraper has its own navigation icon.

## Acceptance and verification

- On mobile in English and Arabic, fail the Members request while Checklists and Taxonomy succeed. The Members tile displays an unavailable message and the other tiles retain their counts.
- Confirm that a successful empty response displays zero, draft and archived checklists are excluded, and the Taxonomy tile uses the full parent-category total.
- Confirm the tiles still open their management pages.

## UI Page Used

- `apps/web` `/admin`

## Backend API Route Used

- `GET /api/v1/users`
- `GET /api/v1/checklists`
- `GET /api/v1/categories`

## Related Files

- `apps/web/src/pages/admin/AdminDashboard.tsx`
- `packages/react-query/src/hooks.ts`
- `packages/locale/src/locales/en/common.json`
- `packages/locale/src/locales/ar/common.json`
- `apps/web/src/components/AdminLayout.tsx`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
