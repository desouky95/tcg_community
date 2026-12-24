# PLAT-007: Start scrape by URL

## Outcome and scope

Admin can queue a scrape for LastSticker collection URLs without editing saved JSON configuration.

## Requirements

- Store scraper inputs in the database queue and query persisted status. The production bundle runs one scraper consumer. Verify a job resumes across a worker restart and retains completed collection artifacts.

- Linked collections are refreshed by the normalized LastSticker URL. A refresh updates cards and the base-card total while preserving administrator metadata. Partial scrapes retain omitted cards. A different resolved path requires explicit relink approval.
- Unlinked sources wait in scrape history for an administrator to link an existing checklist or create a draft. Approval applies the stored preview within 24 hours, checks the target revision, and commits the URL, card changes, and retry receipt together.
- Store new scrape artifacts in shared PostgreSQL so every API replica can list and approve the same previews. Keep local artifact reads for previews created before shared storage was added.
- Show jobs newest first by creation time. For older artifacts without a recorded job timestamp, use the earliest scrape time when available.
- Fetch history when the admin page opens, regains focus, queues a job, or approves a preview. While a job is queued or running, refresh every five seconds. Stop interval requests when every job is complete or failed.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Accept 1–20 HTTPS URLs for `www.laststicker.com/cards/...` in a scrape job request.
- Reject invalid or unsupported URLs before queueing.
- Preserve saved collection-key requests and existing job status and artifact behavior.
- Apply the configured request timeout and minimum interval to submitted URLs.
- Authorize Collector Disk requests with the administrator's session. Apply CSRF protection to job creation.
- When database insertion is enabled, commit the checklist and card changes together. After commit, refresh the saved XLSX in private Spaces storage when enabled.
- In scrape history, the approval target uses the shared `Select`. Job and scrape times both show in the viewer's locale and time zone. Approval and queue errors use the danger status color.

## Acceptance and verification

- In English and Arabic on mobile, the history has one action to open the new-job form. Invalid URLs show a field error and send no request. Valid sources queue together. A failed request preserves entered URLs and shows a visible error. Closing a changed form offers to keep editing or discard the URLs.

- In Scraper, check a populated table at phone width in English and Arabic. Vertical swipes over rows scroll the page. Horizontal swipes reveal the remaining columns from the correct starting edge. Empty and error messages fit the page width and are visible immediately.

- Build maintenance: Unused scraper page imports and hook context fields are removed without changing request behavior. Verified by the collector production build; scenario tests were not run.

- A valid URL request returns a queued job and produces a scrape artifact after completion.
- Invalid URLs return validation or unsupported-URL errors without queueing.
- Existing collection-key requests retain their current behavior.
- Verify the admin flow through the API and inspect the resulting job status and artifact.
- After applying the scrape-artifacts migration, complete a scrape on one API replica and approve it as a new draft from another. Verify the cards and approved history entry from both replicas. Retry the same approval and verify it returns the original checklist ID.
- Open the admin page and confirm no interval requests while idle. Queue two jobs and confirm both appear newest first. Confirm five-second history requests while either job is pending and that the interval stops after both finish. Confirm focus and successful approval each refresh history.
- An authenticated administrator gets HTTP 202 on submission and an empty history on a fresh deployment. An ordinary user cannot list or create jobs through the admin routes.

## UI Page Used

- `apps/web` `/admin/scrapper`

- `apps/web/src/pages/admin/AdminScrapper/AdminScrapper.tsx`
- `apps/web/src/components/patterns/ScrapperModal.tsx`

## Backend API Route Used

- `POST /api/v1/admin/scrapper/jobs/:job/:key/approve` applies a stored preview. The request includes `checklistId` and, for an existing checklist, `expectedChecklistVersion`.

- `POST /api/v1/admin/scrapper/jobs` and `GET /api/v1/admin/scrapper/done` serve Collector Disk.
- `POST /api/v1/scrapper/jobs`, `GET /api/v1/scrapper/jobs/:jobId`, `GET /api/v1/scrapper/collections`, and `GET /api/v1/scrapper/done` serve bearer-authenticated automation.

- The bearer-authenticated job endpoint is exempt from browser CSRF validation.
- Job execution and the automation job-status route use process-local state. Admin history uses shared state and reports a pending job as failed if its worker stops updating it for two minutes. Persisted history and previews remain available across API restarts and replicas.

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
- `apps/api/app/services/scrapers/contracts.ts`
- `apps/api/app/models/scrape_artifact.ts`
- `apps/api/app/models/scrape_job.ts`
- `apps/api/database/migrations/1793900000000_create_scrape_artifacts.ts`
- `apps/api/database/migrations/1794000000000_create_scrape_jobs.ts`
- `apps/api/app/services/checklist_service.ts`
- `packages/api-contracts/src/client.ts`
- `packages/react-query/src/hooks.ts`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
