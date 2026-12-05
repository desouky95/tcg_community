# 004 — Social sign-in auto-create (Firebase plan dropped)

> 2026-12-04: Firebase plan rejected. Implemented instead: Google Identity Services button + One Tap posting an ID token to `POST /api/v1/auth/oauth/google/token` (verified with `jose` against Google JWKS + session nonce); auto-create on an unused Google-verified email; Better Auth, the bridge and the redirect/finish/callback routes removed; Facebook sign-in has no flow now. A native mobile app can post Google ID tokens to the same endpoint (accept its client ID as an extra audience). Original Firebase spec below is historical.

| Field | Value |
|---|---|
| Status | in review |
| Owner | Atlas |
| Worktree | — |
| Branch | — |
| Complexity | critical (authentication) |
| Workflow | Atlas spec -> Forge -> Atlas review -> Scout QA |

## Objective

Google and Facebook sign-in use the Firebase Auth client SDK. The API checks
the Firebase ID token with `firebase-admin` and signs the user into the
existing Adonis `web` session guard. Better Auth is removed from public-web.
A first-time social user with a verified email gets an account created
automatically.

## Context

Current flow (verified):

- `apps/web/src/pages/Signup.tsx:69` and public-web login send the browser to
  `GET /api/v1/auth/oauth/:provider/redirect`.
- `apps/api/app/controllers/facebook_auth_controller.ts` `redirect` creates
  a `SocialAuthAttempt` nonce, then sends the browser to public-web `/social/start`.
- `apps/public-web/app/social/start/route.ts` + `src/lib/auth/better-auth.server.ts`
  run the OAuth through Better Auth. `app/social/bridge/route.ts` encrypts and signs an
  assertion (`PUBLIC_WEB_SOCIAL_AUTH_BRIDGE_SECRET`) and redirects to `.../oauth/:provider/finish`.
- `finish` checks it (`app/services/social_auth_assertion.ts`), then either logs in
  through `ExternalIdentity(provider, provider_subject)` or creates
  `PendingExternalIdentity` and sends the user to `/login/social`
  (`src/components/FacebookCompletion.tsx`). That page can only `link`
  after a password login. Social `signup`/`verify` routes point to `mobileVerificationDisabled`.
- `users`: `username` required + unique, `email` nullable + unique, `password` nullable,
  `mobile` nullable (migration 1793300000000).
- `firebase-admin` is used in `apps/backend` only (FCM, service-account JSON via `cert()`).
  `apps/api` and the frontends do not use Firebase yet.

## Requirements

API (`apps/api`):

- Add `firebase-admin`. Lazy singleton app from env `API_FIREBASE_SERVICE_ACCOUNT`
  (JSON string). Register it in `start/env.ts` and `.env.example`.
- New `POST /api/v1/auth/oauth/firebase` body `{ idToken, destination?, returnTo? }`, with VineJS validation and CSRF/shield like `login`.
  - `verifyIdToken(idToken, true)` (revocation check). Reject if `auth_time` is older than 5 min.
  - Provider is taken from `firebase.sign_in_provider`. Only `google.com` -> `google`
    and `facebook.com` -> `facebook` are accepted.
  - `providerSubject` = `firebase.identities[sign_in_provider][0]` (the Google/Facebook
    user id, **not** the Firebase uid), so existing `external_identities` rows keep matching.
  - Linked identity: same checks as `finish` today (blocked/status/isVerified). Then
    `auth.use('web').login`, update `lastLoginAt`/`version`, set `auth_password_fingerprint`.
  - Not linked, `email_verified === true`, email not used: in one transaction create
    the user (`email`, `emailVerifiedAt`, `isVerified: true`, `fullName` from token `name`,
    `password: null`, generated unique `username`) and the `ExternalIdentity`. Then log in.
  - Not linked, email already used (or no verified email): keep the current pending + link
    flow. Put a random nonce in session `facebook_pending_nonce`, create
    `PendingExternalIdentity` keyed by its hash, and return `{ status: 'link_required' }`.
  - Response: `{ status: 'signed_in', redirectTo }`, using the existing `safeFacebookReturn`
    and the public/collector origins.
- Remove `redirect`, `finish`, `callback`, `social_auth_assertion.ts`, `API_SOCIAL_AUTH_BRIDGE_SECRET`.
  Keep `pending` and `link`. Do not drop tables (`social_auth_attempts` may be dropped in a later task).

public-web (`apps/public-web`):

- Add `firebase`. Client-only init from `NEXT_PUBLIC_FIREBASE_*` (apiKey, authDomain, projectId, appId).
- Google/Facebook buttons: `signInWithPopup` (fallback `signInWithRedirect` when the popup is blocked)
  -> `getIdToken()` -> POST the endpoint -> `signOut(firebaseAuth)` -> follow `redirectTo`,
  or go to `/login/social` on `link_required`.
- New page `/social/start?provider&destination&returnTo` that starts the same flow on load,
  for the collector app.
- Remove `better-auth`, `better-auth.server.ts`, `app/social/start`, `app/social/bridge`
  and the `PUBLIC_WEB_BETTER_AUTH_*`, `*_GOOGLE_*`, `*_FACEBOOK_*` and bridge env vars.

Collector app (`apps/web`): `Signup.tsx` goes to public-web `/social/start` instead of the API redirect.

## Out of scope

- Phone/email Firebase providers, Apple sign-in.
- Using Firebase tokens as the API session (Adonis session stays the source of truth).
- Dropping `social_auth_attempts` / `pending_signup_data`.

## Acceptance criteria

- [ ] An existing Google- or Facebook-linked user signs in via Firebase and lands on `returnTo`.
- [ ] A new Google user with an unused verified email gets an account and is signed in.
- [ ] A new social user whose email belongs to an account goes to `/login/social`, signs in with the password, and links.
- [ ] A forged, expired, revoked or wrong-project token gets 401 and creates no session.
- [ ] A token from another Firebase sign-in provider (password, anonymous, phone) is rejected.
- [ ] No Better Auth code or env vars remain. `pnpm` typecheck/lint pass for api, public-web and web.
- [ ] PRDs updated: add `docs/prds/identity/auth-018-social-sign-in-firebase.md` (required sections) and update `auth-005` and `auth-001` references.

## Edge cases and risks

- **Facebook subject match**: Firebase must use the same Facebook App ID as Better Auth used,
  or app-scoped Facebook ids change and existing links break. Same for the Google OAuth client:
  the Google `sub` is stable across clients in one Google Cloud project, so use the same project.
- Facebook tokens can have no email or an unverified one. Never auto-create or auto-link on an unverified email.
- Username race: retry on a unique violation (`23505`) with a new suffix.
- Auto-create must not take over an account by email. A matching email always needs the password link.
- Firebase authorized domains must include the public-web domains.
- A user created without a password and without a mobile can only sign in socially. Password reset by email still works.

## Testing

Per `AGENTS.md`: no automated tests unless the user asks. Manual: the acceptance criteria above
against a Firebase dev project. Scout QA: popup-blocked fallback, collector redirect, error banners.

## Progress

- Done: spec
- In flight: —
- Next: user approval, then hand to Forge
- Checks run: —

## Review findings

## QA findings

## Log

- 2026-12-04 — Claude — switched to Google Identity Services and removed Better Auth (user decision).
- 2026-12-04 — Atlas — spec drafted. User chose: replace all social auth with Firebase; auto-create on a verified email.
