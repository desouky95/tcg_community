# 013 — Collector Disk standalone repos

| Field | Value |
|---|---|
| Status | approved |
| Owner | Atlas |
| Worktree | n/a (new repos) |
| Branch | main (new repos) |
| Complexity | complex (auth part: critical) |
| Workflow | Atlas spec -> user approval -> Forge scaffold/port per phase -> Atlas review -> Scout QA |

## Objective

Collector Disk runs as its own product: own backend, own users, own database, in one new pnpm monorepo. Existing code in `tcg_community` stays untouched until cutover.

## Decisions (user, 2026-12-24)

- Stack: same as today. AdonisJS 7 API + Vite React web.
- One pnpm monorepo `collector-disk` (sibling of `tcg_community`; changed 2026-12-24 from two repos): `apps/api`, `apps/web`, `packages/*`.
- Own Postgres DB, starts empty. One-off import script from current DB at cutover.
- Own users and auth (email/password, OTP, Google, Facebook) **plus "Continue with Next Pull"**: Next Pull's Adonis API acts as an OAuth2 identity provider; Collector Disk treats it like Google.

## Context (verified)

- Web today: `apps/web` (pages in `apps/web/src/pages`, routes in `apps/web/src/App.tsx`, incl. `/admin`).
- API today: `apps/api` — also identity authority for the storefront (PLAT-001) and Medusa customer mapping.
- Web depends on `@tcg/api-contracts`, `@tcg/auth-client`, `@tcg/react-query`, `@tcg/locale`, `@tcg/ui-web` (+ `@tcg/design-tokens`). API depends on `@tcg/emails`.
- Social login already modelled as `ExternalIdentity` + Ally (`facebook_auth_controller`, `identity_controller`).

## Scope — port to `apps/api`

Keep: auth/identity (incl. OAuth Google/Facebook, OTP, password reset, email verify), profile, account (privacy export, deactivate, delete), categories, checklists, cards + card images, user checklists / collection progress, swaps + swap deals, conversations/messages, reviews, scrapers + jobs, collector admin, configs, mail templates used by those (copy needed parts of `@tcg/emails`).

Drop: `commerce_*` controllers/services/validators, `checkout_guest*`, `commerce-catalog.routes`, Medusa customer mapping, anything only the storefront calls.

New: `nextpull` Ally custom driver → stored as `ExternalIdentity(provider='nextpull')`.

## Scope — port to `apps/web`

Copy `apps/web` minus retired marketplace + `pages/seller` (confirm). Copy shared packages into `packages/` as workspace packages (api-contracts, auth-client, react-query, locale, ui-web, design-tokens, emails), trimmed of storefront-only parts. Tuyau API types shared in-workspace, same as today.

## Scope — change in `tcg_community` (separate task, later)

Next Pull API becomes OAuth2 provider: authorization code + PKCE, `/oauth/authorize` (uses existing session/login page, consent screen), `/oauth/token`, `/oauth/userinfo` (sub, email, email_verified, name, avatar). One registered client (Collector Disk) via env. Critical tier: threat review before merge.

## Phases

1. Scaffold monorepo (pnpm workspaces, as in `tcg_community`) (official generators, lint/format/typecheck/test runner, CI, `.env.example`, `AGENTS.md`, `CLAUDE.md`, `docs/tasks/`). User creates GitHub remote.
2. API port: models + fresh migrations squashed from current schema (collector tables only), services, controllers, routes.
3. Web port: pages, vendored packages, env pointing to new API.
4. Next Pull OAuth provider (tcg_community) + `nextpull` driver (new API).
5. Import script old DB → new DB (users, identities, checklists, cards, images, collections, swaps, conversations). Dry-run mode + counts report.
6. Cutover plan: DNS/env switch, freeze writes, run import, verify, then delete collector code from `tcg_community`.

## Out of scope

- Deleting anything in `tcg_community` before phase 6 sign-off.
- Deploy, domains, cloud accounts, API keys (user creates).
- New features beyond current behaviour.

## Acceptance criteria

- [ ] Monorepo builds, lint, typecheck clean; CI green.
- [ ] Collector journeys work against new API + new DB: sign up/in (password, Google, Facebook, Next Pull), checklists, collection edit, swaps, chat, account settings, admin.
- [ ] No commerce/Medusa code in new monorepo.
- [ ] Import script reproduces counts of old DB collector data; re-runnable.
- [ ] `tcg_community` storefront unaffected until cutover.

## Edge cases and risks

- Same person, old account + Next Pull login: link by verified email only (never unverified), else new account.
- Imported users keep password hashes (same hasher config) so they sign in without reset.
- Card image files on disk must be copied with the import (paths in `cards.image_path`).
- Shared session cookie domain between storefront and collector today; new app needs own cookie name/domain.
- Two copies of code during transition: bug fixes must land in both until cutover.

## Resolved questions (2026-12-24)

- Path: `/Users/ismailmoustafa/Documents/work/next_pull/collector-disk`.
- Drop `pages/seller` and retired Marketplace.
- Next Pull SSO (phase 4) after port works with password/Google/Facebook.

## Progress

- Done: spec; phase 1 scaffold at `../collector-disk` (apps + packages copied verbatim, root config, AGENTS.md, CI, git init, no commit). Deps pinned to this repo's lockfile.
- In flight: none.
- Next: phase 2 API trim.
- Checks run: `pnpm --filter @tcg/api typecheck` -> pass; `pnpm --filter @tcg/web typecheck` -> pass. Lint/build/tests not run.

## Review findings

## QA findings

## Log

- 2026-12-24 — Atlas — spec drafted from user decisions (stack, two repos, own DB, own users + Next Pull SSO).
- 2026-12-24 — Atlas — user switched to single monorepo for web + api.
