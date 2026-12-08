# 007 — Collector onboarding tour

| Field | Value |
|---|---|
| Status | in review |
| Owner | Atlas |
| Worktree | — |
| Branch | onboarding |
| Complexity | standard (apps/web UI only; new dependency; multi-page flow) |
| Workflow | Atlas spec -> Claude implement (fallback: Orca unavailable) -> user review |

> 2026-12-08 decisions (user): progress kept in the browser only (localStorage, per user); tour library is `driver.js`; scope is workspace basics plus a first-collection walkthrough; auto-start on first visit, with replay from the account menu.

## Objective

A signed-in collector who opens the web app for the first time gets a short
guided tour of the Desk. The first time they open a collection, a follow-up tour
walks them through starting it and marking cards. They can skip at any step and
replay the tour from the account menu.

## Context

Verified in the repo:

- `apps/web` is Vite + React 19 + react-router 7, styled with Tailwind 4 and
  `@tcg/ui-web`. There is no existing tour, onboarding or "seen" flag
  (frontend or `@tcg/api-contracts`).
- Routes are in `apps/web/src/App.tsx`. The Desk is `/` and `/dashboard`
  (`apps/web/src/pages/Dashboard/Dashboard.tsx`): catalogue title, search,
  category chips, filter sheet, checklist results grid and load-more.
- Navigation: desktop header nav (`apps/web/src/components/Header.tsx`,
  `workspaceLinks`, visible at `xl` and up) and bottom mobile nav
  (`apps/web/src/components/MobileNav.tsx`, hidden at `xl` and up). Both have
  Desk, My Collections, Swaps, Messages (disabled) and Profile. The account
  menu button in `Header.tsx` opens `UserDrawer.tsx` (Profile, Settings, …).
- Collection page: `apps/web/src/pages/Collection/Collection.tsx`.
  `ProgressBlock` (about line 554) shows **Start tracking**
  (`startTracking.mutate()`) when the user does not track the checklist yet.
  Once tracking, the quick tracker (`collection.tracker.tsx`, `TrackerGrid`)
  lets them tap cards to change owned quantity. The edit/bulk link is at about
  line 328.
- Session user: `useStore((s) => s.user)` (`apps/web/src/store/useStore.ts`)
  and `useTcgSession()` from `@tcg/react-query`.
- i18n: `react-i18next`, strings in `packages/locale/src/locales/{en,ar}/*.json`.
  Arabic is RTL.
- `apps/web/AGENTS.md`: follow `.agents/skills/ui-web-design/SKILL.md`, use
  `@tcg/ui-web` tokens, support dark theme, RTL (logical directions) and reduced
  motion, and update the matching PRD.
- Root `AGENTS.md`: no tests unless the user asks; fallow gates commits.

## Requirements

1. **Dependency**: add `driver.js` (current 1.x) to `apps/web`, following the
   workspace's version convention (`catalog:` if the other UI dependencies use
   it). Import its CSS once.
2. **Desk tour** (auto-starts once per user, on `/` or `/dashboard`, after the
   catalogue has rendered):
   1. Welcome: what Next Pull / Collector Disk is for (no target).
   2. Catalogue search.
   3. Category chips.
   4. First checklist in the results: "Open a checklist to start your
      collection". Skip this step when there are no results.
   5. My Collections nav link.
   6. Swaps nav link.
   7. Account menu button: profile and settings, and "replay this tour here".
   Steps 5–7 must target the nav that is visible at the current viewport
   (header nav at `xl` and up, mobile nav below). Never point at a hidden
   element.
3. **Collection tour** (auto-starts once per user, the first time they open a
   collection page they can edit, after the Desk tour is finished or skipped):
   - If the user is not tracking it yet: point at **Start tracking** and
     explain that it saves their progress.
   - Once they are tracking it (immediately, or after pressing Start in the
     same visit): point at the tracker grid (tap a card to mark it owned; tap
     again to add duplicates), then the edit/bulk action.
   - Record the "start" and "tracker" stages separately, so a user who leaves
     before starting still sees the tracker stage later.
4. **Persistence**: one localStorage key per user, such as
   `np.onboarding.v1:<userId>`, storing each stage's state
   (`done` | `skipped`). Finishing, closing or pressing Esc marks the current
   stage `skipped` or `done`, and it never auto-starts again. A missing or
   corrupt key means "not seen". No API, contract or database change.
5. **Replay**: add a "Take the tour" item to `UserDrawer.tsx`. It clears the
   user's key, closes the drawer, navigates to `/` and starts the Desk tour.
6. **Targets**: use stable `data-tour="…"` attributes, not class names or
   generated ids.
7. **Never auto-start** for anonymous users, on admin or seller routes, on
   shared or public collection routes, or while a dialog or sheet is open.
8. **Copy**: every string goes through i18n, in both `en` and `ar`, under an
   `onboarding` namespace or key group. That includes the button labels
   (next/back/done/skip) and the progress text.
9. **Look and accessibility**:
   - Style the popover to match the Wax design system through driver.js's
     `popoverClass` and app CSS using `@tcg/ui-web` tokens. Support light and
     dark themes.
   - RTL: the popover text, buttons and arrow must read correctly in Arabic.
   - Respect `prefers-reduced-motion` (turn off driver.js animation).
   - The keyboard must work: arrows, Enter, Esc to skip. Focus should be
     visible, and the popover must not trap a user who wants to leave.
   - Touch targets must be at least 44px on mobile.
10. Keep the tour logic small and in one place, e.g.
    `apps/web/src/components/onboarding/` (step definitions, storage helpers,
    a hook that starts a stage). Do not add an orchestration framework.

## Out of scope

- No server-side persistence, analytics or A/B testing.
- No tours for admin, seller, public-web or mobile apps.
- No changes to collection, catalogue or swap behaviour or API contracts.
- No redesign of the pages the tour points at, beyond adding `data-tour`
  attributes.

## Acceptance criteria

- [ ] A new user (clean localStorage) on `/` sees the Desk tour once the
      catalogue renders. Reloading after finishing or skipping does not show it
      again.
- [ ] At a desktop width (≥1280px), the nav steps highlight the header nav. At
      a mobile width (375px), they highlight the bottom nav. No step points at
      a hidden element.
- [ ] With an empty catalogue, the "first checklist" step is skipped without
      errors.
- [ ] Opening a collection page for the first time (after the Desk tour) shows
      the Start-tracking step. Pressing Start tracking moves on to the tracker
      steps.
- [ ] A user who already tracks the collection sees only the tracker steps.
- [ ] "Take the tour" in the account drawer replays the Desk tour.
- [ ] Two users on the same browser each see their own tour.
- [ ] Arabic shows translated copy with correct RTL layout. Dark theme is
      readable. Reduced motion has no animation.
- [ ] The tour never auto-starts on `/admin/*`, `/shared/collection/*`,
      `/collectors/*` or when signed out.
- [ ] `pnpm --filter @tcg/web typecheck`, `lint` and `build` pass.
- [ ] PRD `docs/prds/platform/plat-010-onboarding-tour.md` reflects the final
      files.

## Edge cases and risks

- **Late targets**: the catalogue and tracker load asynchronously. Start a
  stage only after its targets exist. Do not race the loaders.
- **Header animation**: `hideHeader` animates the header off screen. The
  header steps must not run while it is hidden.
- **Route change mid-tour**: if the user navigates away (e.g. clicks a nav
  link the tour highlights), destroy the tour cleanly and mark the stage
  `skipped`.
- **localStorage unavailable** (private mode, quota): fail silently and do not
  show the tour, rather than throwing.
- **RTL**: driver.js has limited RTL support. Verify that arrow and button
  order look right in `ar`, and fix them with CSS if not.
- **New dependency**: `driver.js` is MIT and has no runtime dependencies.
  Confirm the version and licence when adding it.

## Testing

Per the root `AGENTS.md`, do not add or run unit tests unless the user asks.

Required checks:

- `pnpm --filter @tcg/web typecheck`
- `pnpm --filter @tcg/web lint`
- `pnpm --filter @tcg/web build`
- `fallow audit` (the commit hook)

Scout manual QA scenarios: every acceptance criterion above, at 375px and
1440px, in `en` and `ar`, in light and dark themes, plus keyboard-only
navigation.

## Progress

- Done: everything in the requirements above.
  - `driver.js` ^1.14.0 added via the pnpm catalog (MIT licence, no dependencies).
  - `apps/web/src/components/onboarding/useOnboardingTour.ts`: step definitions, per-user localStorage progress and the `useOnboardingTour(stage, ready)` hook.
  - `data-tour` targets added in Dashboard, Header, MobileNav and Collection. A replay item was added to UserDrawer. Copy is in `en`/`ar` `common.json` under `onboarding`. Wax popover styles are in `apps/web/src/index.css`.
- Deviations:
  - A stage is saved as `skipped` the moment it is shown, then upgraded to `done` when finished, so a reload or navigation mid-tour never replays it.
  - The tracker step highlights the card index toolbar, not the whole index, which is taller than the screen.
- Next: user review and commit.
- Checks run:
  - `pnpm --filter @tcg/web typecheck` -> pass.
  - eslint on the changed files -> pass. Full `lint` -> 8 errors and 2 warnings, all in untouched files and the same on `main`.
  - `pnpm --filter @tcg/web build` -> pass.
  - `fallow audit --base main` -> `warn`. Remaining warnings: driver.js class names flagged as unreferenced, which is a false positive because the library adds them at runtime; plus inherited findings.
  - Manual browser QA against a throwaway mock API (the root `.env` points the API at a remote DigitalOcean database, so the real backend was not used):
    - 1440px dark, `en`: all 7 Desk steps; "Got it" saves `desk: done`; no replay after reload.
    - Collection: the start step, then Start tracking moves to the tracker and edit steps.
    - Esc skips the tour.
    - 375px light, `ar`: correct RTL; the nav steps highlight the bottom nav.
    - Replay from the drawer restarts the Desk tour.
  - Not checked: reduced motion (code path only), an empty catalogue, and two users on one browser (the storage key is per user id).

## Review findings

## QA findings

## Log

- 2026-12-08 — Atlas — Spec drafted on branch `onboarding`. User decisions
  recorded above. Orca is unavailable (`orca: command not found`), so Forge and
  Scout delegation is blocked.
- 2026-12-08 — Claude — The user asked for more collection onboarding.
  - Before tracking: intro, community totals, card list, download/edit, start.
  - Once tracking: progress, search, view toggle, show filter, tile or table row, edit/share/download.
  - Verified with the mock API: 1440px table path (5 + 6 steps) and 375px grid path.
- 2026-12-08 — Claude — User said to implement it here. Implemented and
  manually verified (see Progress). Handed back for user review.
