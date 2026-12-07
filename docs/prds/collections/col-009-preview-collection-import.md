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
- apps/web/src/pages/CollectionEdit.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
