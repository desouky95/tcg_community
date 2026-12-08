# PLAT-010: Collector onboarding tour


## Outcome and scope

A signed-in collector who is new to the web app gets a guided tour of the Desk. The first time they open a collection they can edit, a follow-up tour shows how to start tracking it and mark cards. Each stage shows once per user per browser, can be skipped at any step, and can be replayed from the account menu. The tour is frontend-only: no API, contract or database change.

## Requirements

- The tour uses `driver.js`, styled with `@tcg/ui-web` tokens, and supports light and dark themes, RTL (Arabic) and `prefers-reduced-motion`.
- Desk stage: welcome, catalogue search, category chips, the first checklist result (skipped when there are none), My Collections, Swaps and the account menu. The nav steps target whichever nav is visible (the header at `xl` and up, the bottom nav below).
- Collection stage, before tracking: an intro, community totals (desktop only), the card list, the download/edit actions, then Start tracking.
- Collection stage, once tracking: progress, card search, the grid/table toggle, the show filter (all/owned/missing/spares), then either the first quick-tap tile (grid) or the first table row (table), then the edit/share/download actions. Steps whose target is not on screen are dropped. The start and tracker stages are recorded separately.
- Progress is stored in localStorage under `np.onboarding.v1:<userId>` for each stage: `skipped` as soon as the stage is shown, and `done` once it is finished. A stage never auto-starts twice. A missing or corrupt value means "not seen". If storage is unavailable, the tour does not show.
- The tour never auto-starts for anonymous users, on admin, seller, shared or public collection routes, or while a dialog is open.
- "Take the tour" in the account drawer clears the user's progress and replays the Desk stage.
- All copy, including the button labels and progress text, is translated in `en` and `ar`.
- The tour is keyboard operable (arrows, Enter, Esc to skip) with visible focus, and has touch targets of at least 44px.

## Acceptance and verification

- A new user sees the Desk stage once. After they finish or skip, it does not return on reload.
- At 375px and 1440px, every step highlights a visible element.
- A collection opened for the first time shows the 5 pre-tracking steps (4 on mobile). Pressing Start tracking moves on to the tracker steps. A user who already tracks it sees only the tracker steps: 6 in either view, with the tile step in the grid and the row step in the table.
- Replay from the account drawer works. Two users on one browser keep separate progress.
- In Arabic the layout is correct RTL, and dark theme is legible. With reduced motion there is no animation.
- `pnpm --filter @tcg/web typecheck`, `lint` and `build` pass. Manual QA covers the scenarios above (no unit tests unless requested).

## UI Page Used
- apps/web `/` and `/dashboard` (Desk)
- apps/web `/collection/:id` (Collection)
- apps/web account drawer (replay)

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- docs/tasks/007-onboarding-tour.md
- pnpm-workspace.yaml
- apps/web/package.json
- apps/web/src/components/onboarding/useOnboardingTour.ts
- apps/web/src/index.css
- apps/web/src/pages/Dashboard/Dashboard.tsx
- apps/web/src/pages/Collection/Collection.tsx
- apps/web/src/pages/Collection/collection.tracker.tsx
- apps/web/src/components/Header.tsx
- apps/web/src/components/MobileNav.tsx
- apps/web/src/components/UserDrawer.tsx
- packages/locale/src/locales/en/common.json
- packages/locale/src/locales/ar/common.json

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
