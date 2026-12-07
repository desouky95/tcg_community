# PLAT-007: Start scrape by URL

## Outcome and scope

Admin can queue a scrape for LastSticker collection URLs without editing saved JSON configuration.

## Requirements

- Linked collections are refreshed by the normalized LastSticker URL. A refresh updates cards and the base-card total while preserving administrator metadata. Partial scrapes retain omitted cards. A different resolved path requires explicit relink approval.
- Unlinked sources wait in scrape history for an administrator to link an existing checklist or create a draft. Approval applies the stored preview within 24 hours, checks the target revision, and commits the URL, card changes, and retry receipt together.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Accept 1–20 HTTPS URLs for `www.laststicker.com/cards/...` in a scrape job request.
- Reject invalid or unsupported URLs before queueing.
- Preserve saved collection-key requests and existing job status and artifact behavior.
- Apply the configured request timeout and minimum interval to submitted URLs.
- Authorize Collector Disk requests with the administrator's session. Apply CSRF protection to job creation.
- When database insertion is enabled, commit the checklist and card changes together. After commit, refresh the saved XLSX in private Spaces storage when enabled.

## Acceptance and verification

- Build maintenance: Unused scraper page imports and hook context fields are removed without changing request behavior. Verified by the collector production build; scenario tests were not run.

- A valid URL request returns a queued job and produces a scrape artifact after completion.
- Invalid URLs return validation or unsupported-URL errors without queueing.
- Existing collection-key requests retain their current behavior.
- Verify the admin flow through the API and inspect the resulting job status and artifact.
- An authenticated administrator gets HTTP 202 on submission and an empty history on a fresh deployment. An ordinary user cannot list or create jobs through the admin routes.

## UI Page Used

- `apps/web/src/pages/admin/AdminScrapper/AdminScrapper.tsx`
- `apps/web/src/components/patterns/ScrapperModal.tsx`

## Backend API Route Used

- `POST /api/v1/admin/scrapper/jobs/:job/:key/approve` applies a stored preview. The request includes `checklistId` and, for an existing checklist, `expectedChecklistVersion`.

- `POST /api/v1/admin/scrapper/jobs` and `GET /api/v1/admin/scrapper/done` serve Collector Disk.
- `POST /api/v1/scrapper/jobs`, `GET /api/v1/scrapper/jobs/:jobId`, `GET /api/v1/scrapper/collections`, and `GET /api/v1/scrapper/done` serve bearer-authenticated automation.

- The bearer-authenticated job endpoint is exempt from browser CSRF validation.
- Job state is process-local. Restarting the API loses pending jobs and job status.

## Related Files

- `apps/api/app/services/checklist_card_updates.ts`
- `apps/api/database/migrations/1793400000000_add_safe_checklist_updates.ts`

- apps/api/config/shield.ts
- apps/web/src/pages/admin/AdminScrapper/AdminScrapper.tsx

- `apps/api/app/controllers/scrappers_controller.ts`
- `apps/api/start/routes/v1/admin.routes.ts`
- `apps/web/src/lib/api.ts`
- `apps/mock-api/src/mocks/handlers/scraper.ts`
- `apps/api/app/validators/scraper.ts`
- `apps/api/app/services/scrapers/scrape_job_runner.ts`
- `apps/api/app/services/checklist_service.ts`
- `packages/api-contracts/src/client.ts`
- `packages/react-query/src/hooks.ts`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
