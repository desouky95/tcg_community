# SYS-008: Recover from API failure


## Outcome and scope

Retryable failures preserve input and expose a bounded retry.

## Requirements

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Report unexpected API failures (5xx) and queue jobs that exhaust their retries to PostHog when `API_POSTHOG_KEY` is set; mask emails and phone numbers in error messages and never send request bodies.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: Global toast exists; recovery varies. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/app/exceptions/handler.ts
- apps/api/app/services/error_tracker.ts
- apps/api/providers/app_provider.ts
- apps/api/start/env.ts
- apps/web/src/main.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
