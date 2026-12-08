# COL-009: Preview collection import


## Outcome and scope

The user receives row-level validation before mutation. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- The preview is tied to the current checklist revision and accepts active base cards.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- In the web collection editor, the import panel and its preview sit in the sidebar above Collection controls on desktop (≥64rem). On smaller screens both open in an "Import & controls" side sheet from the page header.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Columns are read by position, matching the export: A Number, E Hold, F Offer, G Wanted quantity. With F empty (the sample file), Hold is copies owned: owned = Hold, offered = Hold − 1. With F filled (an export), Hold is the album copy: owned = 1 + Offer when Hold or Offer is above 0. Old exports with Hold = total copies import the same. G accepts a whole number 0–1000 or yes/no/true/false; empty with Hold 1+ removes the card from the wanted list; empty with Hold 0 leaves it unchanged unless the collection's auto-wanted setting is on, in which case the card is marked wanted (keeping any saved wanted count). The preview token covers the auto-wanted setting, so changing it between preview and commit requires a new preview. An exported file imports back unchanged.
- The import section offers "Download sample file": the checklist download (`GET /checklists/:id/download`) listing every card in the export layout (Number, Name, Type, Section, Hold, Offer, Wanted quantity) with Hold, Offer and Wanted quantity empty.
- "Include empty Hold as missing" is off by default in the web editor, matching the API default; when off, rows with an empty Hold are skipped.
- The import section explains the file, puts the "Include empty Hold as missing" option (with a hint that it saves those cards as wanted) before the file picker, and shows the preview inline: file name, valid and error counts, a scrollable list of row errors with a fix hint, and "Import N rows" / Cancel. Import stays disabled while any row has an error. Preview and commit failures show localized messages.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: Import exists without explicit preview contract. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/api/app/services/checklist_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- packages/locale/src/locales/en/common.json
- packages/locale/src/locales/ar/common.json

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
