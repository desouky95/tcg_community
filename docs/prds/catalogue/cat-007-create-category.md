# CAT-007: Create category


## Outcome and scope

An administrator creates a published category or subcategory visible in taxonomy. The API may also accept an explicit draft status.

## Requirements

- The category endpoint validates names, parent and status, rejects duplicates, and creates initial subcategories atomically.
- The admin form submits the selected category type and waits for API success before navigating; newly created categories default to published so they appear in the taxonomy list.
- Taxonomy writes allow authenticated `admin` and `super_admin` roles.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- `AdminCategoryFormPage` renders the create form only for `/admin/categories/new`; edit routes render `CategoryEditForm`. Validation messages are translation keys shown through `t()`. The parent picker uses a `Select.Value` placeholder.

## Acceptance and verification

- Build maintenance: Category creation form schemas use a string category name matching the API payload. Production forms omit development-only React Hook Form debug panels. Verified by the collector production build; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/api CategoriesController.store. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/web/src/pages/admin/AdminCategories/AdminCategoryFormPage.tsx

## Backend API Route Used
- POST /api/v1/categories

## Related Files
- apps/web/src/components/molecules/CategoryAddForm/CategoryAddForm.hook.ts
- apps/api/start/routes/v1/admin.routes.ts
- apps/api/app/middleware/admin_middleware.ts
- apps/api/app/controllers/catalogue_controller.ts
- apps/api/database/seeders/main_seeder.ts
- apps/web/src/pages/admin/AdminCategories/AdminCategoryFormPage.tsx
- packages/api-contracts/src/client.ts
- packages/react-query/src/hooks.ts
- `packages/locale/src/locales/en/common.json`
- `packages/locale/src/locales/ar/common.json`

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
