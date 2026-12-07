# AUTH-009: Handle expired or revoked session


## Outcome and scope

The client clears private state and returns the user to sign-in.

## Requirements

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- The collector session cache key no longer includes the page URL, so changing a filter or search (`?category=`, `?q=`) does not show "Restoring your session…" or remount the page. Verified by typecheck; scenario tests were not run.
- Session restore and auth redirects ("Restoring your session…", "Redirecting to sign in…", "Redirecting to authentication…") and `UserSessionProvider` show the full-screen `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck and a browser render; tests were not run.
- Before the JS bundle loads, `apps/web/index.html` shows a CSS-only animated Next Pull logo inside `#root` (themed from the saved `tcg-theme` before first paint); React replaces it on mount. Verified in a browser.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: ProtectedRoute exists; refresh/revocation UX is partial. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- apps/web/src/App.tsx
- packages/react-query/src/session.tsx
- apps/web/src/providers/ApiHooksProvider.tsx
- apps/web/src/providers/UserSessionProvider.tsx
- apps/web/index.html
- packages/ui-web/src/components/primitives/brand-logo/index.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
