# COL-004: View public collection


## Outcome and scope

A visibility-filtered collection is shown without private notes. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Shared and public lists omit archived base cards. Saved quantities are retained for restoration.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Show missing items and duplicates with their quantities, ordered by the card or sticker's checklist order rather than its number.
- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Public and shared views read missing and duplicate counts from `missing_list` / `duplicates_list`; details and export read wanted counts from `missing_list`. Saves also persist per-card `wanted_quantity`.
- The sharer controls the link. `lists=missing` or `lists=duplicates` limits the response to one section (default: both); `missing=unowned` lists every card the collector holds no copy of as missing (quantity at least 1), alongside wanted cards. These options only shape the view; nothing is saved, so the stored wanted list stays accurate for swaps. The response echoes `lists` and `missingMode`.
- The web share page forwards the link's query string to the API, shows only the returned sections, notes when missing includes every unowned card, and shows a copy count on missing cards only above one. Its loading, unavailable and byline text is localized.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/web/src/pages/Collection.tsx. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/pages/SharedCollection.tsx
- apps/web/src/components/collections/ShareCollectionMenu.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
