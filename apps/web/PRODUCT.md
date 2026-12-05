# Collector Disk

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Signed-in trading-card collectors use Collector Disk to manage their collections, find other collectors, and coordinate swaps. They use account settings to control their own experience, visibility, communications, and personal data.

## Product Purpose

Collector Disk is the collector workspace in the Next Pull project. Collection and checklist tools help collectors track what they own and what they are missing. Collector profiles, swaps, and conversations support exchange with other collectors.

## Operating Context

Collectors manage their public profile and mobile number through profile editing. Account settings cover language, appearance, profile and collection visibility, email and WhatsApp preferences, data export, deactivation, and deletion. Routine preferences and privacy controls are equally important to the account settings experience.

## Capabilities and Constraints

- Data exports contain profile, collection, and conversation data. Downloads expire seven days after the request.
- Deactivation disables sign-in. Personal-data deletion anonymizes eligible profile data and disables the account. Collections and retained shared records remain.
- The broader product context lives in `docs/PRODUCT.md`. Collector Disk uses the shared web design system and the existing authenticated app shell.

## Evidence on Hand

- `src/App.tsx` registers the collector workspace routes, including `/settings` and `/profile/edit`.
- `src/pages/AccountSettings.tsx` owns account settings. `src/pages/ProfileEdit.tsx` owns profile editing.
- `../../docs/prds/identity/` documents the account preference, deactivation, export, and deletion scenarios.

## Accessibility & Inclusion

Support English and Arabic, including right-to-left layouts, and preserve readable contrast, visible keyboard focus, and feedback conveyed through text.
