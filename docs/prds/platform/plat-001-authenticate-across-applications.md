# PLAT-001: Authenticate across applications

## Outcome and scope

A user can authenticate with their AdonisJS account across the storefront and Collector Disk.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`, `BACKEND_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- AdonisJS is the identity authority; define a secure, verified integration to Medusa customer accounts without sharing passwords or creating duplicate identities. Token exchange and session details require technical design.
- Storefront commerce actions resolve the Medusa customer through the persisted Adonis user mapping; matching email alone never claims an existing guest customer without email verification.
- Verified checkout guests have a separate Adonis identity and Medusa guest customer. Their email verification does not grant account access. See [Checkout](../storefront/shop-005-checkout.md).
- Checkout verifies the linked Adonis account before sending the storefront-only completion credential to Medusa. An account-linked cart stays with its current customer.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.
- Silent auth records a signed-in user's request IP and its country (`ip-location-api`, GeoLite2 data, auto-updated twice weekly, baked into the API Docker image) at most once per UTC day (`users.last_ip`, `country_code`, `geo_checked_at`), after the response path, never failing the request. A changed country is pushed to the linked Medusa customer as `metadata.country_code`. Private or unknown IPs are skipped. Enabled only when `API_GEOIP_ENABLED=true`. The site must credit MaxMind for GeoLite2 data. The IP is the leftmost `X-Forwarded-For` entry, because Cloudflare's public edge address follows it in production; without the header it is the connection IP. Clients can spoof that entry, so use it only for this record, never for access control or rate limits. `request.ip()` itself trusts `X-Forwarded-For` only from loopback and private-network proxies. Tracking failures are logged as `User country tracking failed`. In production `PUBLIC_WEB_API_URL` must be the loopback URL: a public URL makes storefront server calls record the server's own country. Only the latest IP is kept; guests are not tracked. Medusa admin shows it on the customer page (flag, name, code, or "Not recorded yet").

## Acceptance and verification

- Loading states for Facebook sign-in completion use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- Check that the desktop authentication panel uses readable light text on Signal Navy, with lime emphasis on the headline and visible focus on the logo link.

- Check that storefront social completion uses the shared auth fields, buttons, and links, with readable error messages and visible keyboard focus in both themes. The legacy Facebook entry redirects to social completion.

- Verify that completing sign-in on the storefront refreshes the visible session after Next.js navigation and that Collector Disk destinations still load through a full browser navigation.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.
- Sign in from a public IP with `API_GEOIP_ENABLED=true`: the user row gets `last_ip`, `country_code` and today's `geo_checked_at` once; later requests the same day write nothing; the linked Medusa customer shows `metadata.country_code`. Not verified in a running stack.

## UI Page Used

- `/login` and `/login/facebook` (public storefront)
- Medusa admin `/app/customers/:id` (country widget)
- N/A — no dedicated UI page

## Backend API Route Used

- `/api/v1/auth/oauth/{facebook,google}/{redirect,callback,pending,signup,verify,link}`
- The disabled social signup and verification POST routes use Tuyau names `auth.oauth_signup` and `auth.oauth_verify`.
- `/api/v1/auth/commerce/customer`
- N/A — no HTTP route

## Related Files
- packages/ui-web/src/components/primitives/brand-logo/index.tsx

- apps/api/database/migrations
- apps/api/database/seeders
- apps/api/app/controllers/commerce_controller.ts
- apps/api/app/services/commerce_customer_service.ts
- apps/api/app/validators/commerce_customer.ts
- apps/backend/src/api/store/community/customer-link/route.ts
- apps/api/app/services/user_geo_service.ts
- apps/backend/src/admin/widgets/customer-country.tsx
- apps/api/app/middleware/silent_auth_middleware.ts
- apps/api/config/app.ts
- Dockerfile
- apps/api/database/migrations/1798200000000_add_user_geo.ts
- apps/cms/config

An existing account whose email is verified is linked automatically when Google reports the same verified email (case-insensitive); any other existing account must sign in with its password and explicitly confirm linking; a new account is created and linked only after mobile verification. Pending identities expire after 20 minutes and no identity is linked to an account with an unverified email. Provider access tokens are not stored. Production signup remains blocked until OTP delivery is configured.

Related social sign-in implementation: `apps/api/app/controllers/facebook_auth_controller.ts`, `apps/api/app/services/facebook_identity_service.ts`, `apps/api/database/migrations/1792700000000_create_facebook_identities.ts`, `apps/public-web/src/components/FacebookCompletion.tsx`, and `apps/api/docs/facebook-login.md`. The same routes are available for both providers; existing Facebook paths remain supported. Pending records created before the provider migration default to Facebook. Lucid models `apps/api/app/models/pending_external_identity.ts` and `apps/api/app/models/external_identity.ts` own social identity persistence; pending signup and OTP verification remain transaction-bound. The shared authentication shell uses document scrolling and provider-branded social controls; public login preserves a safe return path when navigating to signup. Public login, signup, OTP verification, and provider-neutral social completion run in `apps/public-web`; Google sign-in uses Google Identity Services (button and One Tap) in the browser; the API verifies the Google ID token and owns the session. Facebook sign-in is unavailable until a provider flow is reintroduced. Collector Disk entry points preserve a collector destination; public entry defaults to the public site. The `social_auth_attempts` table from `1792900000000_create_social_auth_attempts.ts` is no longer used and may be dropped later.

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
