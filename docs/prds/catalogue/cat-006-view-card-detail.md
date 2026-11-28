# CAT-006: View card detail


## Outcome and scope

Canonical card metadata and associated availability are shown. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

The API returns the selected card, its base card, and non-archived variants.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- Session-authenticated `GET /api/v1/catalogue/cards/:id`

## Related Files
- apps/api/start/routes/v1/checklists.routes.ts
- apps/api/app/controllers/catalogue_controller.ts
- apps/web/src/pages/Checklists.tsx
- apps/public-web/app/(shared-layout)/checklists/page.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
