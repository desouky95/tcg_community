# SYS-008: Recover from API failure


## Outcome and scope

Retryable failures preserve input and expose a bounded retry.

## Requirements

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Report unexpected API failures (5xx) and queue jobs that exhaust their retries to PostHog when `API_POSTHOG_KEY` is set; mask emails and phone numbers in error messages and never send request bodies.
- When `PUBLIC_WEB_POSTHOG_KEY` is set at runtime, the storefront server reports uncaught render, route, action and proxy errors, and Medusa calls that return 5xx or get no response even when the page catches them. Events carry the route pattern or a masked request path, never the query string. Each distinct error is sent once per 10 minutes, with at most 100 events per 10 minutes, to protect the monthly quota. This involves no browser code, so it does not depend on replay or consent.
- When `NEXT_PUBLIC_POSTHOG_KEY` is set at build time, the storefront reports uncaught browser errors and 5xx responses from the API and Medusa to PostHog, and session replay shows the screen around the error. Replay masks all text, inputs and spoken attributes, URLs lose their query string, and nothing is stored in the browser.
- The PostHog project decides which sessions are recorded: enable session replay with one trigger group matching the `$exception` event. Without that group every session is recorded.
- Keep `NEXT_PUBLIC_POSTHOG_KEY` empty in production until the cookie and privacy policies disclose replay and any required consent is collected; both policies currently state there is no optional analytics.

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
- apps/public-web/instrumentation-client.ts
- apps/public-web/instrumentation.ts
- apps/public-web/src/lib/error-tracker.ts
- apps/public-web/src/lib/error-tracker.server.ts
- apps/public-web/src/lib/redact.ts
- apps/public-web/src/lib/clients/adonis.ts
- apps/public-web/src/lib/clients/medusa.ts
- Dockerfile
- infra/compose.build.yaml
- .github/workflows/deploy.yml

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
