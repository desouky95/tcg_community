# CAT-008: Edit category


## Outcome and scope

Category metadata changes with an audit record. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- The category endpoint validates its input and rejects duplicate names.
- Taxonomy writes allow authenticated `admin` and `super_admin` roles.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- The name field and its Update and Archive buttons sit in one form, so Enter saves. The description and name hint follow whether the category is a parent or a subcategory. The back link reads "Back to {name}" from one translation key.
- A successful update shows a toast. A failed update shows the API message, or a translated fallback when the API gives none.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: Admin UI exists; update contract incomplete. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/web/src/pages/admin/AdminCategories/AdminCategoryFormPage.tsx

## Backend API Route Used
- PUT /api/v1/categories/:id

## Related Files
- apps/api/start/routes/v1/admin.routes.ts
- apps/api/app/middleware/admin_middleware.ts
- apps/api/app/controllers/catalogue_controller.ts
- apps/web/src/components/molecules/CategoryEditForm/CategoryEditForm.tsx
- apps/web/src/components/molecules/CategoryEditForm/CategoryEditForm.hook.ts
- `packages/locale/src/locales/en/common.json`
- `packages/locale/src/locales/ar/common.json`

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
