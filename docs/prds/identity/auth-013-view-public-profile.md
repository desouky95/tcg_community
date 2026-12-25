# AUTH-013: View public collector profile


## Outcome and scope

Only public collector information is returned.

## Requirements

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Tracked collections: other members see only `public` collections, none when the owner's `showCollection` is off, and only the lists named in each collection's `shareLists`. `admin` and `super_admin` see every collection with all lists, including inactive, blocked or hidden profiles.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- `/profile/:id` is public in Collector Disk. Guests see the profile and reviews; the review form is replaced by a sign-in link that returns to the profile.

## Acceptance and verification

- Verify profile text and icons meet 4.5:1 in light and dark (text uses `brand-ink`, never the navy `primary` fills).
- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/web/src/pages/Profile.tsx; apps/api ProfileController.show. This pointer is not a fresh implementation audit.

## UI Page Used
- `apps/web` `/profile/:id`

## Backend API Route Used
- `GET /api/v1/users/:id`
- `GET /api/v1/users/:id/reviews`

## Related Files
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- apps/web/src/App.tsx
- apps/web/src/pages/Profile.tsx
- packages/locale/src/locales/en/common.json
- packages/locale/src/locales/ar/common.json
- apps/api/app/controllers/profile_controller.ts
- apps/api/app/transformers/user_transformer.ts

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
