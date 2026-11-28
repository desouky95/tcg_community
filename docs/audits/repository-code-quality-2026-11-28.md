# Next Pull repository code-quality audit

28 November 2026 · Branch `checkout` · Baseline commit `e462e81` plus local tracked and untracked checkout work

## Skills by app

| App or layer | Skills for review and later upgrades |
| --- | --- |
| `public-web` | Next.js App Router Patterns, Medusa Storefronts, Vercel React Best Practices, UI Web Design. Use Accessibility for keyboard, focus, and Arabic layout checks. |
| `web` | Vite Patterns, Vercel React Best Practices, UI Web Design. Use Table State for collection and admin grids. |
| `api` | AdonisJS v7, PostgreSQL. Use Database Migrations for data changes and API Design for shared response contracts. |
| `backend` | Building with Medusa, Medusa Admin Dashboard Customizations, PostgreSQL. |
| `cms` | TypeScript Patterns and Backend Patterns. Use the installed Strapi code for version-specific behavior. |
| `mcp` | MCP Server Patterns and TypeScript Patterns. |
| `mock-api` | API Design, TypeScript Patterns, MSW. |
| Packages and deployment | Monorepo Management, Docker Patterns, Deployment Patterns. |

Ponytail Review guides prioritization across apps. Use the scoped app instructions and PRDs when implementing fixes.

## Overall assessment

**5/10 for the repository.** This is a qualitative release-readiness score. Core catalog and collection functions have identifiable service boundaries and existing test source. Release risk sits in checkout consistency, collection writes, the gated community features, and missing production verification.

Scope includes all seven apps, seven shared packages, the deployment bundle and CI, and an inventory of all 121 scenario PRDs. I traced routes, service boundaries and representative code for each feature family. Scores for individual scenarios use the observed path or the missing entry point. Low confidence marks limited evidence. Runtime behavior, production settings, database state, third-party delivery and real traffic remain unverified. I assumed the repo's [low-traffic launch](../deployment/01-architecture-budget.md) and [single-instance bundle](../prds/_shared/deployment-and-recovery.md). Concurrent browser tabs and simultaneous requests still count at that scale.

**Scale.** 8–10 = strong static evidence and sound safeguards. 6–7 = coherent implementation with bounded gaps. 4–5 = material reliability, maintainability or verification gaps. 1–3 = unsafe or materially partial. NR = gated, planned, or prototype behavior where a production implementation score would mislead. Scores are judgment calls.

| App | Score | Correctness and safety | Reliability and scale | Maintainability and evidence |
| --- | ---: | --- | --- | --- |
| [public-web](../../apps/public-web) | 5/10 | Product paths separate missing from unavailable. Checkout review and payment can diverge. | Cart actions and CMS reads degrade differently. Several critical requests have no common deadline or recovery contract. | Shared UI and catalog helpers help. Checkout spans a large hook and page, and storefront test files lack a root test entry. |
| [web](../../apps/web) | 5/10 | Collection, admin, settings, chat and profile paths exist. User-visible safeguards depend on Adonis. | Chat and config poll. Global route keys remount the route tree on navigation. | Shared hooks and UI are useful. Legacy auth pages and marketplace implementation still coexist with redirect and retirement routes. |
| [api](../../apps/api) | 5/10 | Vine validation and participant/owner checks exist in many paths. Swap acceptance, reviews, imports and version enforcement fail key invariants. | Reused database transactions and locks are good. Chat fan-out and scraper lifecycle need work. | Existing Japa suites cover identity and collections. Old and new contracts coexist, and some scenario pointers are stale. |
| [backend](../../apps/backend) | 5/10 | Commerce workflows, guest proofs, inventory and admin checks provide a base. Final checkout reads are split and missing-list availability can overstate stock. | External card-catalog calls lack a deadline. Missing-list requests load and sort thousands of variants per page. | Good use of Medusa workflows for missing-list changes. Direct cross-module writes and checkout integration coverage limited to one fixture reduce confidence. |
| [cms](../../apps/cms) | 6/10 | Draft/publish, structured schemas, admin-only collection lookup, and media restrictions. | Remote collection failure is visible. Selected-ID lookup can still leave an indefinite checking state. | Thin Strapi routes, generated types and a focused plugin test. Selection state and response typing are fragile. |
| [mcp](../../apps/mcp) | 6/10 | Read-only catalog tools with bounded input for Medusa. Local login uses a loopback listener, one-time token, origin check and in-memory cookies. | Adonis calls have a 15-second deadline. Adonis catalog tools expose uneven pagination. | Three small modules. No dedicated test entry for login lifecycle, session expiry or tool responses. |
| [mock-api](../../apps/mock-api) | 4/10 | Predictable MSW fixtures are useful for views. Authentication fixtures disagree with active API behavior. | Stateless auth fixtures cannot model a session ending. | Domain-separated handlers. Legacy fixture server and MSW handlers create two sources of truth. |
| Deployment and CI | 5/10 | Namespaced runtime config and supervised processes. Publish lacks a checked migration gate and the bundle omits the API queue worker. | Parallel loopback probes with deadlines. Single-instance Redis durability is a documented limit. | Deployment and recovery docs exist. Test wiring and artifact promotion are the largest gaps. |

## Upgrade priorities

- **P1 before shipping the affected path.** Fix F01–F05 for commerce, F06–F07 for collection and catalog writes, F10 for enabled privacy exports, and F11 if the browser credential was built or distributed. Keep swaps disabled while F08 is open. Gate review submissions on F09.
- **P2 next.** Fix F12–F20. Start with release verification, then tackle the highest-volume page or queue supported by actual measurements.
- **P3 after behavior is stable.** Remove unreachable UI and stub routes after checking callers, consolidate repeated region lookup, and collapse duplicate API client interceptors and legacy fixtures. F21 records specific candidates.

## Findings

### P1 · Correctness, authorization and recovery

| ID | Case and impact | Smallest upgrade and acceptance check |
| --- | --- | --- |
| F01 | The review snapshot omits the selected payment provider. A second tab can replace InstaPay with cash on delivery at the same total, while the first tab shows InstaPay confirmation. [Review snapshot](../../apps/public-web/src/lib/commerce/checkout-review.ts#L4) | Include the active provider in the reviewed values. Render confirmation from the completed order. Check two tabs switching the payment method at the same total. |
| F02 | The storefront reads reviewed values, Medusa middleware reads the customer, and completion rereads the cart later. A write between those reads can change reviewed items or the linked customer. [Storefront action](../../apps/public-web/src/lib/commerce/checkout-actions.ts#L284) · [Authorization](../../apps/backend/src/api/checkout-authorization.ts#L16) · [Completion hook](../../apps/backend/src/workflows/hooks/product-availability.ts#L51) | Pass expected review values and customer into completion. Compare under the cart lock before order creation. Exercise interleaved item updates and guest-to-account linking. |
| F03 | InstaPay can show transfer instructions after staff change a cart item to Coming Soon. Completion rejects it after the shopper may have paid. [Handoff](../../apps/public-web/src/lib/commerce/checkout-actions.ts#L48) · [Eligibility hook](../../apps/backend/src/workflows/hooks/product-availability.ts#L51) | Reuse current product eligibility for the handoff and keep the completion check. Change a product after cart addition and verify that the transfer page withholds instructions. |
| F04 | A definite validation rejection enters the same locked state as a lost order response. A guest whose order did land can lose the reference. [Order action](../../apps/public-web/src/lib/commerce/checkout-actions.ts#L313) · [Submit state](../../apps/public-web/app/%28shared-layout%29/checkout/use-checkout.ts#L389) | Map known rejection cases to recoverable states. Resolve unknown outcomes by cart and return the original reference when available. Check both an inventory rejection and a lost response after a successful write. |
| F05 | Missing-list availability sums stocked quantity and drops reservation data. If the last unit is reserved, the page can still show it as available. [Missing-list read](../../apps/backend/src/api/store/missing-lists/%5Bproduct_id%5D/cards/route.ts#L52) | Use Medusa's available quantity at the applicable location. Check one stocked and one reserved unit against listing and cart behavior. |
| F06 | Collection mutations take an expected version, but the shared lock ignores it. A stale editor or spreadsheet preview can overwrite a newer update. [Collection lock](../../apps/api/app/services/collection_progress_service.ts#L117) · [Commit](../../apps/api/app/controllers/collection_progress_controller.ts#L216) | Compare the expected version after locking. Return a conflict and preserve the newer record. Check stale batch edit, visibility change, reset and import. |
| F07 | The staged catalog import stores only a summary. Commit and rollback update the import status without applying or reversing catalog rows. The separate scraper can also delete cards before a replacement insert fails. [Import handlers](../../apps/api/app/controllers/catalogue_controller.ts#L299) · [Scraper write](../../apps/api/app/services/scrapers/scrape_job_runner.ts#L222) | Disable success responses for the status-only flow until it has a transactional apply and rollback path. Put scraper writes in one transaction and preserve linked IDs. Check a failed replacement and confirm prior cards remain. |
| F08 | With swaps enabled, deal acceptance checks only the requester differs from the proposer and the deal is pending. It skips the participant check used by other actions. Postal and in-person completion also have incomplete state checks. [Swap controller](../../apps/api/app/controllers/swap_deals_controller.ts#L66) · [Feature gate](../../apps/api/app/middleware/swap_unavailable_middleware.ts#L5) | Share a participant check and validate the permitted transition inside a transaction. Cover a nonparticipant and each invalid state before enabling swaps. |
| F09 | A signed-in account can review a target without a completed swap. Concurrent create requests can both pass the existing-review check and create duplicate rows. [Review write](../../apps/api/app/controllers/reviews_controller.ts#L13) · [Review schema](../../apps/api/database/migrations/1775041959191_create_reviews_table.ts#L7) | Enforce completed counterparty eligibility and one review per allowed key at the database boundary. Check self-review, unrelated users and concurrent submissions. |
| F10 | With the documented database queue driver, a privacy request can be accepted and remain queued. The bundled launcher starts the HTTP API without its queue worker. [Queue config](../../apps/api/config/queue.ts#L4) · [Export dispatch](../../apps/api/app/controllers/identity_controller.ts#L169) · [Bundle launcher](../../infra/start-app-platform.sh#L62) | Run a supervised Adonis worker. Store export artifacts where both worker and download endpoint can read them after a replacement. Verify request, download, expiry and cleanup. |
| F11 | Collector Disk takes the scraper bearer credential from a Vite public variable. When supplied at build time, that credential is distributed to browsers. The Adonis scraper route uses that bearer as its access check. [Browser client](../../apps/web/src/lib/api.ts#L5) · [Scraper routes](../../apps/api/start/routes/v1/scrapper.routes.ts#L5) | Use the existing server-side admin auth boundary for browser operations, and keep automation credentials server-side. Check delivered bundles and rotate any credential that was distributed. Actual deployed value was not inspected. |

### P2 · Reliability, testing and operability

| ID | Case and impact | Smallest upgrade and acceptance check |
| --- | --- | --- |
| F12 | A conversation list request reads the full list then issues an unread count query for each conversation, while the client polls every ten seconds. Opposite-direction simultaneous creates can also bypass the ordered pair uniqueness rule. [List and create](../../apps/api/app/controllers/conversations_controller.ts#L18) · [Index](../../apps/api/database/migrations/1776183058219_create_conversations_table.ts#L12) · [Polling hooks](../../packages/react-query/src/hooks.ts#L453) | Normalize the participant pair and page the list. Group unread counts in one query. Check simultaneous first contact and a list with many conversations. |
| F13 | The checklist create handler checks the cover upload but leaves workbook validation to a helper that silently returns for an invalid workbook upload. A checklist can return 201 with no imported cards after the requested import was skipped. [Import helper](../../apps/api/app/controllers/checklists_controller.ts#L81) · [Create handler](../../apps/api/app/controllers/checklists_controller.ts#L134) | Reject an invalid supplied workbook before opening the transaction. Check an invalid file extension or size and confirm no checklist was created. |
| F14 | A slow card-catalog upstream can hold Medusa reads and workflows. Missing-list pagination fetches up to 5,000 variants before filtering and slicing. [Adapter](../../apps/backend/src/modules/card-catalog/service.ts#L85) · [Store route](../../apps/backend/src/api/store/missing-lists/%5Bproduct_id%5D/cards/route.ts#L52) | Add a deadline and preserve failure categories. Measure a representative large list and push search and paging down if needed. Check slow upstream fallback and late pages. |
| F15 | If a saved CMS collection ID lookup fails, the picker can stay on “checking selection” even when the search list loads. Lookup responses use `any`. [Collection picker](../../apps/cms/src/admin/components/MedusaCollectionInput.tsx#L31) | Use a typed response and an explicit failed lookup state with retry. Check outage, missing ID and changing selection during a pending request. |
| F16 | The MCP checklist list, lookup and card tools lack shared pagination controls. A large catalog or checklist can yield an oversized response or only the backend's default page. [MCP tools](../../apps/mcp/src/index.ts#L24) · [Checklist list](../../apps/api/app/controllers/checklists_controller.ts#L25) | Follow the API's actual paging contract and expose bounded controls where supported. Check results beyond the first page. |
| F17 | The mock signup returns an OTP challenge, `/auth/me` always returns a user, and logout does not change that. The current API sends immediate signup success and mobile OTP routes are disabled. [Mock auth](../../apps/mock-api/src/mocks/handlers/auth.ts#L14) · [API auth routes](../../apps/api/start/routes/v1/auth.routes.ts#L7) | Share typed fixtures for current guest and signed-in modes. Keep explicitly named legacy fixtures only where needed. Check signup, logout and unauthenticated session bootstrap. |
| F18 | The root test script skips apps without a generic `test` script. Storefront tests and Medusa's named suites therefore do not run through it. The deployment workflow builds and pushes the rolling tag without a test or migration checkpoint. [Root scripts](../../package.json#L20) · [Workflow](../../.github/workflows/deploy.yml#L30) | Wire explicit suite commands into PR CI and validate the immutable image after migrations before promoting it. Repair checkout form mocks that target deleted modules. |
| F19 | A burst can exhaust the shared 30-per-minute guest code budget. The root environment example also omits four variables required by Adonis mail validation. [Send budget](../../apps/api/app/services/checkout_guest_service.ts#L32) · [Required env](../../apps/api/start/env.ts#L81) · [Root example](../../.env.example) | Set a per-source request limit before the upstream lookup. Keep the hard global cap. Document all four required keys with blank credentials and check fresh boot plus throttling. |
| F20 | Adonis and Medusa configure TLS without verifying the database certificate. Bundle readiness checks HTTP responses, so it can pass with a broken DB route. [Adonis DB](../../apps/api/config/database.ts#L58) · [Medusa config](../../apps/backend/medusa-config.ts#L47) · [Readiness](../../infra/bundle-readiness.mjs#L7) | Use the deployed database CA and check a minimal database-backed readiness path. Verify the managed DB connection and a deliberate database outage in staging. |

### P3 · Simplification

**F21.** Remove the no-op request and response interceptors in the shared client once caller behavior is checked. Resolve the registered empty Adonis batch handler and retired marketplace pages against their consumers before deleting them. Merge the storefront's repeated region lookup once call sites agree on missing-region behavior. The two no-op interceptor registrations alone account for 17 removable lines. [Shared client](../../packages/api-contracts/src/client.ts#L126) · [Empty batch handler](../../apps/api/app/controllers/cards_controller.ts#L17) · [Retired route](../../apps/web/src/App.tsx#L120) · [Shop region lookup](../../apps/public-web/src/lib/catalog/shop-data.server.ts#L12) · [Product region lookup](../../apps/public-web/src/lib/catalog/product-detail.server.ts#L4)

## Shared packages and cross-cutting quality

| Surface | Score | Evidence and next upgrade |
| --- | ---: | --- |
| [api-contracts](../../packages/api-contracts) | 6/10 | Shared query options and typed wrappers. Explicitly align active response envelopes and timeouts. Remove pass-through interceptors. F11, F17, F21. |
| [auth-client](../../packages/auth-client) | 7/10 | Shared session bootstrap and destination filtering. Verify session expiry and cross-app redirects with real cookie settings. |
| [react-query](../../packages/react-query) | 6/10 | Shared cache keys and mutations. Polling and authentication cache boundaries need explicit tests, including sign-out and account switch. F12. |
| [ui-web](../../packages/ui-web) | 6/10 | Reusable Radix primitives, store patterns and direct component tests. Repair stale checkout mocks and verify keyboard navigation, focus restoration and mobile input. F18. |
| [design-tokens](../../packages/design-tokens) | 7/10 | Shared source of UI values. Audit hard-coded color/type rules only where they cause cross-app drift. |
| [locale](../../packages/locale) | 6/10 | Shared locale resources and fallback. Arabic, right-to-left layout and untranslated strings need browser checks across both clients. |
| [strapi-client](../../packages/strapi-client) | 6/10 | Generated content contracts. Make the existing schema drift check part of CI. |
| Security and privacy | 4/10 | Ship gates center on business authorization, bounded inputs, retention and database trust. F08–F11, F17, F19, F20. This is a source review of application safeguards. |
| Data integrity and migrations | 4/10 | Existing constraints and locks establish a base. Add atomic version checks and make import, rollback, worker storage and migration sequencing observable. F02, F06–F10, F18. |
| Accessibility and localization | 6/10, low confidence | Shared labels, focus indicators, status roles and translation resources exist. No browser, assistive-tech, contrast or Arabic-layout verification. |
| Operations and observability | 5/10 | Named process logs and deadline-bounded probes help diagnosis. Correlate checkout and sync failures across services, use bounded structured logs, and verify backup restoration. |
| Performance and scale | 5/10, low confidence | Some batching, paging and fallbacks exist. Investigate chat fan-out, missing-list full reads and repeated unbounded upstream calls first. No load measurements. |
| Testing and release | 4/10 | Existing tests cover representative routes and components. Build-only CI, omitted suites and incomplete cross-service cases undermine release confidence. F18. |

## Feature areas beyond the scenario index

| Feature | Quality | Evidence and focus |
| --- | ---: | --- |
| Storefront legal pages and draft gate | 7/10 | Published slug allowlist and legal document tests. The approval list is empty in this checkout. Versioned acceptance is a separate release requirement. [Publication gate](../../apps/public-web/src/lib/legal/publication.ts#L14) |
| Storefront CMS homepage and transitions | 6/10 | Published-only queries and setup/unavailable fallback. Remove the full homepage payload log and decide caching using measured traffic. [Homepage adapter](../../apps/public-web/src/lib/cms/homepage.server.ts#L61) |
| Public marketplace and swap demo | NR · prototype | Public marketplace detail uses fixtures. Collector Disk marketplace is retired. Treat the public demo as separate from active commerce. [Public listing detail](../../apps/public-web/app/%28shared-layout%29/marketplace/%5Bid%5D/page.tsx) · [Collector routes](../../apps/web/src/App.tsx#L165) |
| Medusa card sales and variant cart | 5/10 | Custom pricing and cart workflows sit next to native cart behavior. Verify quantities, inventory reservation, unavailable cards and pricing in the same region. [Card sales route](../../apps/backend/src/api/store/card-sales/%5Bproduct_id%5D/route.ts) · [Cart workflow](../../apps/backend/src/workflows/add-card-sale-items-to-cart.ts) |
| Medusa to Strapi product sync | 6/10 | Per-product lock, bounded HTTP calls and identity conflict checks. Sequential variant updates can leave a partial mirror until retry. Product deletion retention is intentional in code. [Sync](../../apps/backend/src/integrations/strapi/product-sync.ts#L87) |
| Product AVIF upload and media | 6/10 | Admin upload policy, byte cap and file-brand detection. Verify valid decoding, storage replacement and persistence through the actual host. [Validation](../../apps/backend/src/api/admin/products/%5Bid%5D/avif/validation.ts) · [Upload workflow](../../apps/backend/src/workflows/upload-product-avif.ts) |
| CMS content schemas and media | 6/10 | Homepage, banners, transitions and catalog metadata use structured content. Verify publish permissions and Spaces media lifecycle. [CMS plugins](../../apps/cms/config/plugins.ts) |
| MCP login and session | 7/10 | Loopback-only listener, origin check, random temporary token and candidate cookie jar. Verify cancel, expiration and failed login in each supported OS. [Login](../../apps/mcp/src/login.ts#L8) |
| MCP catalog tools | 5/10 | Bounded Medusa controls and a single upstream adapter. Adonis paging and error-path verification need work. F16. |
| Mock suites and legacy fixtures | 4/10 | Domain split makes MSW easy to extend. Auth drift shows where contract checks matter. F17. |
| Order lifecycle email | NR · no implementation found | Guest checkout codes use Adonis Mail. The backend subscriber inventory contains Strapi sync and no order lifecycle email subscriber. [Backend subscribers](../../apps/backend/src/subscribers) |
| Scraper operations | 4/10 | Input allowlist, interval control and parser test. Jobs and status are process-local. The write path needs transaction and restart recovery. F07, F11. |
| Deployment, backups and migration tooling | 5/10 | Root Compose, bundle supervisor, independently scoped variables and restore guidance exist. Run a restore drill and prove promotion with the actual application image. F10, F18, F20. |

## Scenario-by-scenario inventory

The score applies to the implementation path identified in the evidence column. **Implemented** means the entry point exists in the repo. **Partial** means part of the named scenario exists. **Gated**, **Planned**, and **Disabled** rows use NR when the scenario cannot be evaluated as an active implementation. **Framework** marks paths largely supplied by a dependency and scored with limited direct evidence. Confidence below is about sufficiency of static evidence. Every row links to the owning PRD. Source anchors resolve relative to this report.

### Catalogue

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [CAT-001 · Browse catalogue categories](../prds/catalogue/cat-001-browse-categories.md) | Implemented | 6/10 | High | Category listing has a dedicated controller and category suite. [Source](../../apps/api/app/controllers/categories_controller.ts) |
| [CAT-002 · View category detail](../prds/catalogue/cat-002-view-category-detail.md) | Implemented | 6/10 | Medium | Category detail consumes shared category data. Verify archive semantics across the legacy and new reads. [Source](../../apps/api/app/controllers/categories_controller.ts) |
| [CAT-003 · Browse checklists](../prds/catalogue/cat-003-browse-checklists.md) | Implemented | 5/10 | High | Search and category filtering exist. The list fetches all matches. [Source](../../apps/api/app/controllers/checklists_controller.ts) |
| [CAT-004 · View checklist detail](../prds/catalogue/cat-004-view-checklist-detail.md) | Implemented | 6/10 | Medium | Dedicated checklist service and cover tests. Verify large nested relations and storage replacement. [Source](../../apps/api/app/controllers/checklists_controller.ts) |
| [CAT-005 · Search and filter cards](../prds/catalogue/cat-005-search-filter-cards.md) | Implemented | 5/10 | Medium | Search and filters exist under the authenticated checklist route. The legacy batch handler is empty. F21. [Source](../../apps/api/app/controllers/cards_controller.ts) |
| [CAT-006 · View card detail](../prds/catalogue/cat-006-view-card-detail.md) | Partial | 5/10 | Medium | Commerce card identities are available through the protected catalog API. Public detail entry points differ by app. [Source](../../apps/api/start/routes/v1/commerce-catalog.routes.ts) |
| [CAT-007 · Create category](../prds/catalogue/cat-007-create-category.md) | Implemented | 6/10 | Medium | Category creation validates the parent and wraps children in the same transaction. [Source](../../apps/api/app/controllers/catalogue_controller.ts) |
| [CAT-008 · Edit category](../prds/catalogue/cat-008-edit-category.md) | Implemented | 5/10 | High | Version is checked before saving. Concurrent writers can both pass the check. [Source](../../apps/api/app/controllers/catalogue_controller.ts) |
| [CAT-009 · Archive category](../prds/catalogue/cat-009-archive-category.md) | Implemented | 5/10 | Medium | Archive changes state. Verify every legacy reader filters the archived state. [Source](../../apps/api/app/controllers/catalogue_controller.ts) |
| [CAT-010 · Manage subcategories](../prds/catalogue/cat-010-manage-subcategories.md) | Partial | 5/10 | Medium | Child creation and lookup exist. Reparenting logic appears only in inactive code. [Source](../../apps/api/app/controllers/catalogue_controller.ts) |
| [CAT-011 · Create checklist](../prds/catalogue/cat-011-create-checklist.md) | Implemented | 5/10 | High | Uses transactional creation and compensates failed cover storage. Invalid spreadsheet can be skipped. F13. [Source](../../apps/api/app/controllers/checklists_controller.ts) |
| [CAT-012 · Edit checklist](../prds/catalogue/cat-012-edit-checklist.md) | Implemented | 6/10 | Medium | Versioned cover URLs and cleanup are covered by existing tests. Verify concurrent changes. [Source](../../apps/api/app/controllers/checklists_controller.ts) |
| [CAT-013 · Archive checklist](../prds/catalogue/cat-013-archive-checklist.md) | Implemented | 5/10 | Medium | Version check and archive update are separate. Verify legacy listing and existing collections. [Source](../../apps/api/app/controllers/catalogue_controller.ts) |
| [CAT-014 · Validate catalogue import](../prds/catalogue/cat-014-validate-catalogue-import.md) | Partial | 3/10 | High | Validation persists a summary but does not persist import rows. Invalid input shape handling is weak. F07. [Source](../../apps/api/app/controllers/catalogue_controller.ts) |
| [CAT-015 · Commit catalogue import](../prds/catalogue/cat-015-commit-catalogue-import.md) | Partial | 2/10 | High | Commit only updates the staged import status. The separate checklist upload path does import cards. F07. [Source](../../apps/api/app/controllers/catalogue_controller.ts) |
| [CAT-016 · Roll back catalogue import](../prds/catalogue/cat-016-rollback-catalogue-import.md) | Partial | 2/10 | High | Rollback only changes the status. F07. [Source](../../apps/api/app/controllers/catalogue_controller.ts) |
| [CAT-017 · Create missing-list draft product](../prds/catalogue/cat-017-create-missing-list-draft.md) | Implemented | 6/10 | High | Medusa workflow creates a draft and inventory, with card identity checks. Verify retry and stock across locations. F05. [Source](../../apps/backend/src/workflows/missing-list.ts) |

### Chat

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [CHAT-001 · List conversations](../prds/chat/chat-001-list-conversations.md) | Implemented | 4/10 | High | List is unbounded and fetches unread counts one conversation at a time. F12. [Source](../../apps/api/app/controllers/conversations_controller.ts) |
| [CHAT-002 · Find or create direct conversation](../prds/chat/chat-002-find-create-conversation.md) | Implemented | 4/10 | High | Looks up both pair orders before create. Concurrent requests can create opposing rows. F12. [Source](../../apps/api/app/controllers/conversations_controller.ts) |
| [CHAT-003 · Open conversation history](../prds/chat/chat-003-open-conversation.md) | Implemented | 5/10 | High | Participant guard exists. GET mutates read state and accepts unchecked paging inputs. [Source](../../apps/api/app/controllers/conversations_controller.ts) |
| [CHAT-004 · Send text message](../prds/chat/chat-004-send-text-message.md) | Implemented | 5/10 | High | Text and membership are validated. A retry after a lost response lacks a stable message ID. [Source](../../apps/api/app/controllers/conversations_controller.ts) |
| [CHAT-005 · Receive realtime message](../prds/chat/chat-005-receive-realtime-message.md) | Partial | 5/10 | High | Three-second message polling provides updates. No separate realtime transport surfaced. [Source](../../packages/react-query/src/hooks.ts) |
| [CHAT-006 · Mark messages read](../prds/chat/chat-006-mark-messages-read.md) | Partial | 4/10 | High | Opening history marks all unread messages read. No explicit acknowledgement route. [Source](../../apps/api/app/controllers/conversations_controller.ts) |
| [CHAT-007 · Send message attachment](../prds/chat/chat-007-send-message-attachment.md) | Planned | NR | High | Routes expose text send only. [Source](../../apps/api/start/routes/v1/conversations.routes.ts) |
| [CHAT-008 · Retry failed message](../prds/chat/chat-008-retry-failed-message.md) | Partial | 4/10 | High | Failed send restores text. No message ID contract or durable retry state. [Source](../../apps/web/src/pages/Chat.tsx) |
| [CHAT-009 · Synchronize offline messages](../prds/chat/chat-009-sync-offline-messages.md) | Planned | NR | Medium | No offline message sync entry point found. [Source](../../apps/api/start/routes/v1/conversations.routes.ts) |
| [CHAT-010 · Report conversation](../prds/chat/chat-010-report-conversation.md) | Planned | NR | Medium | No conversation reporting route found. [Source](../../apps/api/start/routes/v1/conversations.routes.ts) |
| [CHAT-011 · Block conversation participant](../prds/chat/chat-011-block-conversation-participant.md) | Planned | NR | Medium | No participant-level block route found. [Source](../../apps/api/start/routes/v1/conversations.routes.ts) |

### Collections

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [COL-001 · Start collection from checklist](../prds/collections/col-001-start-collection.md) | Implemented | 7/10 | High | Insert uses a database conflict boundary for one collection per user and checklist. [Source](../../apps/api/app/services/collection_progress_service.ts) |
| [COL-002 · View collection dashboard](../prds/collections/col-002-view-collection-dashboard.md) | Implemented | 6/10 | Medium | Dashboard route and UI exist. Check large collections and request fan-out. [Source](../../apps/api/app/controllers/collection_progress_controller.ts) |
| [COL-003 · View own collection](../prds/collections/col-003-view-own-collection.md) | Implemented | 6/10 | Medium | Detailed owner view and component tests exist, alongside a legacy detail route. [Source](../../apps/web/src/pages/Collection/Collection.tsx) |
| [COL-004 · View public collection](../prds/collections/col-004-view-public-collection.md) | Implemented | 7/10 | High | Public and unlisted visibility checks include active status, blocked status and preferences. [Source](../../apps/api/app/controllers/collection_progress_controller.ts) |
| [COL-005 · Update card ownership](../prds/collections/col-005-update-card-ownership.md) | Implemented | 4/10 | High | Batch validates card membership and quantities but ignores expected version. F06. [Source](../../apps/api/app/services/collection_progress_service.ts) |
| [COL-006 · Track duplicate or offered cards](../prds/collections/col-006-track-duplicates-offers.md) | Implemented | 4/10 | High | Offered values are tracked. The guard that rejects offered quantity above owned quantity is commented out. [Source](../../apps/api/app/services/collection_progress_service.ts) |
| [COL-007 · Track wanted or missing cards](../prds/collections/col-007-track-wanted-missing.md) | Implemented | 6/10 | Medium | Wanted quantities have nonnegative integer validation. Verify all legacy adapters preserve counts. [Source](../../apps/api/app/services/collection_progress_service.ts) |
| [COL-008 · Bulk edit collection](../prds/collections/col-008-bulk-edit-collection.md) | Implemented | 4/10 | High | Transactions serialize writes, but stale writes can still succeed. F06. [Source](../../apps/api/app/services/collection_progress_service.ts) |
| [COL-009 · Preview collection import](../prds/collections/col-009-preview-collection-import.md) | Implemented | 7/10 | High | Preview binds file, account, collection, version and options in a token. [Source](../../apps/api/app/controllers/collection_progress_controller.ts) |
| [COL-010 · Commit collection import](../prds/collections/col-010-commit-collection-import.md) | Implemented | 4/10 | High | Commit verifies preview token but misses the locked version check. F06. [Source](../../apps/api/app/controllers/collection_progress_controller.ts) |
| [COL-011 · Export collection](../prds/collections/col-011-export-collection.md) | Implemented | 6/10 | Medium | Export route exists. Verify row count, memory and large workbook behavior. [Source](../../apps/api/app/controllers/collection_progress_controller.ts) |
| [COL-012 · Manage collection visibility](../prds/collections/col-012-manage-collection-visibility.md) | Implemented | 5/10 | High | Shared links depend on visibility and token. Stale requests can change visibility. F06. [Source](../../apps/api/app/services/collection_progress_service.ts) |
| [COL-013 · Reset or remove collection](../prds/collections/col-013-reset-remove-collection.md) | Partial | 4/10 | High | Reset route exists. Removal behavior and version protection remain incomplete. F06. [Source](../../apps/api/start/routes/v1/users.routes.ts) |

### Identity

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [AUTH-001 · Register an account](../prds/identity/auth-001-register-account.md) | Implemented | 6/10 | High | Password signup returns immediate account creation under the temporary mobile verification policy. [Source](../../apps/api/app/controllers/auth_controller.ts) |
| [AUTH-002 · Request signup OTP](../prds/identity/auth-002-request-signup-otp.md) | Disabled | NR | High | Signup code endpoint is routed to the disabled handler. [Source](../../apps/api/start/routes/v1/auth.routes.ts) |
| [AUTH-003 · Verify mobile OTP](../prds/identity/auth-003-verify-mobile-otp.md) | Disabled | NR | High | Mobile verify endpoint and the storefront page indicate disabled verification. [Source](../../apps/api/start/routes/v1/auth.routes.ts) |
| [AUTH-004 · Resend mobile OTP](../prds/identity/auth-004-resend-mobile-otp.md) | Disabled | NR | High | Resend follows the disabled mobile code route. [Source](../../apps/api/start/routes/v1/auth.routes.ts) |
| [AUTH-005 · Sign in with password](../prds/identity/auth-005-sign-in-password.md) | Implemented | 6/10 | Medium | Password sign-in exists with functional test source. Verify configured throttling. [Source](../../apps/api/app/controllers/auth_controller.ts) |
| [AUTH-006 · Sign in with OTP](../prds/identity/auth-006-sign-in-otp.md) | Disabled | NR | High | OTP login route points to the disabled handler. [Source](../../apps/api/start/routes/v1/auth.routes.ts) |
| [AUTH-007 · Recover forgotten password](../prds/identity/auth-007-recover-password.md) | Disabled | NR | High | Password recovery route points to the disabled handler. [Source](../../apps/api/start/routes/v1/auth.routes.ts) |
| [AUTH-008 · Log out current session](../prds/identity/auth-008-logout-session.md) | Implemented | 6/10 | Medium | Logout route exists. Verify cross-app cookie cleanup and cached identity. [Source](../../apps/api/start/routes/v1/auth.routes.ts) |
| [AUTH-009 · Handle expired or revoked session](../prds/identity/auth-009-handle-session-expiry.md) | Partial | 5/10 | Medium | Shared bootstrap distinguishes states. Verify stale session and account switch. [Source](../../packages/react-query/src/session.tsx) |
| [AUTH-010 · View own profile](../prds/identity/auth-010-view-own-profile.md) | Implemented | 6/10 | Medium | Own-profile response and client UI exist. Check payload size with many checklists. [Source](../../apps/api/app/controllers/profile_controller.ts) |
| [AUTH-011 · Edit profile](../prds/identity/auth-011-edit-profile.md) | Implemented | 6/10 | Medium | Profile validation exists. Changes requiring mobile delivery have separate limitations. [Source](../../apps/api/app/controllers/profile_controller.ts) |
| [AUTH-012 · Change mobile and reverify](../prds/identity/auth-012-change-mobile-reverify.md) | Partial | 3/10 | High | Mobile change depends on delivery availability. Production mock delivery is explicitly blocked. [Source](../../apps/api/app/controllers/profile_controller.ts) |
| [AUTH-013 · View public collector profile](../prds/identity/auth-013-view-public-profile.md) | Implemented | 7/10 | High | Public profile checks status, block state and privacy preferences. [Source](../../apps/api/app/controllers/profile_controller.ts) |
| [AUTH-014 · Manage account preferences](../prds/identity/auth-014-manage-account-preferences.md) | Implemented | 6/10 | Medium | Preferences UI and API exist. Verify concurrent edits and locale propagation. [Source](../../apps/web/src/pages/AccountSettings.tsx) |
| [AUTH-015 · Deactivate account](../prds/identity/auth-015-deactivate-account.md) | Implemented | 6/10 | Medium | Deactivation updates state and ends the active session. Verify other clients and downstream records. [Source](../../apps/api/app/controllers/identity_controller.ts) |
| [AUTH-016 · Export personal data](../prds/identity/auth-016-export-personal-data.md) | Implemented | 4/10 | High | Export routes scope access. Bundle omits the worker and stores downloads on local disk. F10. [Source](../../apps/api/app/controllers/identity_controller.ts) |
| [AUTH-017 · Delete or anonymize personal data](../prds/identity/auth-017-delete-personal-data.md) | Implemented | 5/10 | High | Deletion anonymizes the Adonis identity and revokes tokens. Audit mapped commerce data, retention and export cleanup across services. [Source](../../apps/api/app/controllers/identity_controller.ts) |

### Notifications

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [NTF-001 · List notifications](../prds/notifications/ntf-001-list-notifications.md) | Planned | NR | Medium | No standalone notification list route found. [Source](../../apps/api/start/routes/v1/index.ts) |
| [NTF-002 · Mark notification read](../prds/notifications/ntf-002-mark-notification-read.md) | Planned | NR | Medium | No notification read endpoint found. [Source](../../apps/api/start/routes/v1/index.ts) |
| [NTF-003 · Mark all notifications read](../prds/notifications/ntf-003-mark-all-notifications-read.md) | Planned | NR | Medium | No bulk notification read endpoint found. [Source](../../apps/api/start/routes/v1/index.ts) |
| [NTF-004 · Deliver realtime notification](../prds/notifications/ntf-004-deliver-realtime-notification.md) | Planned | NR | Medium | No realtime notification channel found. [Source](../../apps/api/start/routes/v1/index.ts) |
| [NTF-005 · Register mobile push device](../prds/notifications/ntf-005-register-push-device.md) | Planned | NR | Medium | No push registration entry point found. [Source](../../apps/api/start/routes/v1/index.ts) |
| [NTF-006 · Manage notification preferences](../prds/notifications/ntf-006-manage-notification-preferences.md) | Planned | NR | Medium | General account communication preferences exist. No dedicated notification preference path found. [Source](../../apps/api/start/routes/v1/users.routes.ts) |
| [NTF-007 · Retry failed notification](../prds/notifications/ntf-007-retry-failed-notification.md) | Planned | NR | Medium | No notification retry workflow found. [Source](../../apps/api/start/routes/v1/index.ts) |
| [NTF-008 · Dead-letter notification](../prds/notifications/ntf-008-dead-letter-notification.md) | Planned | NR | Medium | No notification dead-letter workflow found. [Source](../../apps/api/start/routes/v1/index.ts) |

### Platform

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [PLAT-001 · Authenticate across applications](../prds/platform/plat-001-authenticate-across-applications.md) | Implemented | 6/10 | Medium | Cross-app login and social routes exist. Verify cookie, callback and account-link behavior in deployed topology. [Source](../../apps/api/start/routes/v1/auth.routes.ts) |
| [PLAT-002 · Initialize AdonisJS data](../prds/platform/plat-002-initialize-adonisjs-data.md) | Implemented | 6/10 | Low | API seeders exist. Fresh database and rerun behavior remain unverified. [Source](../../apps/api/database/seeders) |
| [PLAT-003 · Initialize Medusa data](../prds/platform/plat-003-initialize-medusa-data.md) | Implemented | 6/10 | Low | Medusa initialization script exists. Fresh and existing database runs remain unverified. [Source](../../apps/backend/src/migration-scripts/initial-data-seed.ts) |
| [PLAT-004 · Initialize Strapi data](../prds/platform/plat-004-initialize-strapi-data.md) | Partial | 5/10 | Low | Operational CMS initialization documented. Content, roles and spaces still depend on environment setup. [Source](../../docs/prds/platform/plat-004-initialize-strapi-data.md) |
| [PLAT-005 · Verify database setup](../prds/platform/plat-005-verify-database-setup.md) | Partial | 5/10 | Medium | Migration commands and responsiveness probe exist. Database-backed readiness remains open. F20. [Source](../../docs/prds/_shared/deployment-and-recovery.md) |
| [PLAT-006 · Configure swap operations](../prds/platform/plat-006-configure-swap-operations.md) | Implemented | 7/10 | High | Adonis exposes feature state and middleware defaults closed. Re-enable only after deal checks. F08. [Source](../../apps/api/app/controllers/configs_controller.ts) |
| [PLAT-007 · Start scrape by URL](../prds/platform/plat-007-start-scrape-by-url.md) | Implemented | 4/10 | High | Starts allowlisted jobs with interval control. State is process-local and replacement writes are non-atomic. F07, F11. [Source](../../apps/api/app/services/scrapers/scrape_job_runner.ts) |
| [PLAT-008 · Maintain Medusa admin session](../prds/platform/plat-008-maintain-medusa-admin-session.md) | Framework | 5/10 | Low | Admin sessions depend on Medusa and the configured runtime. Login persistence and deployment cookie handling remain unverified. [Source](../../apps/backend/medusa-config.ts) |

### Reviews

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [REV-001 · View collector reviews](../prds/reviews/rev-001-view-collector-reviews.md) | Implemented | 5/10 | High | Public reviews query preloads a reviewer summary and returns all matches. [Source](../../apps/api/app/controllers/reviews_controller.ts) |
| [REV-002 · Check review eligibility](../prds/reviews/rev-002-check-review-eligibility.md) | Partial | 2/10 | High | Review write does not check a completed counterparty. F09. [Source](../../apps/api/app/controllers/reviews_controller.ts) |
| [REV-003 · Submit review](../prds/reviews/rev-003-submit-review.md) | Partial | 3/10 | High | Basic fields are validated. Eligibility and a uniqueness constraint are missing. F09. [Source](../../apps/api/app/controllers/reviews_controller.ts) |
| [REV-004 · Edit review](../prds/reviews/rev-004-edit-review.md) | Partial | 4/10 | High | Updating a prior pair works on the same path. Concurrent creates and eligibility remain open. F09. [Source](../../apps/api/app/controllers/reviews_controller.ts) |
| [REV-005 · Report abusive review](../prds/reviews/rev-005-report-abusive-review.md) | Planned | NR | Medium | No review reporting route found. [Source](../../apps/api/start/routes/v1/users.routes.ts) |
| [REV-006 · Moderate review](../prds/reviews/rev-006-moderate-review.md) | Planned | NR | Medium | No moderation route for reviews found. [Source](../../apps/api/start/routes/v1/users.routes.ts) |
| [REV-007 · Recalculate reputation](../prds/reviews/rev-007-recalculate-reputation.md) | Partial | 4/10 | High | Calculates a score after writes and returns it. No separate recalculation worker found. [Source](../../apps/api/app/controllers/reviews_controller.ts) |
| [REV-008 · Remove review](../prds/reviews/rev-008-remove-review.md) | Planned | NR | Medium | No review removal route found. [Source](../../apps/api/start/routes/v1/users.routes.ts) |

### Storefront

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [SHOP-001 · Introduce Collector Disk](../prds/storefront/shop-001-introduce-collector-disk.md) | Implemented | 7/10 | Medium | Dedicated Collector Disk introduction and links. Verify keyboard and mobile layout. [Source](../../apps/public-web/app/%28shared-layout%29/collector-disk/page.tsx) |
| [SHOP-002 · Browse products](../prds/storefront/shop-002-browse-products.md) | Implemented | 6/10 | Medium | URL-driven filter/paging logic and test source. Measure upstream calls and limit assumptions. [Source](../../apps/public-web/src/lib/catalog/shop-data.server.ts) |
| [SHOP-003 · View product](../prds/storefront/shop-003-view-product.md) | Implemented | 7/10 | Medium | Product reads distinguish empty and failure, with a no-price fallback. Verify variants and currency. [Source](../../apps/public-web/src/lib/catalog/product-detail.server.ts) |
| [SHOP-004 · Manage cart](../prds/storefront/shop-004-manage-cart.md) | Implemented | 6/10 | Medium | Cart actions validate variants and quantity, with cookie-based persistence. Verify concurrent edits and completed-cart recovery. [Source](../../apps/public-web/src/lib/commerce/cart-actions.ts) |
| [SHOP-005 · Checkout](../prds/storefront/shop-005-checkout.md) | Implemented | 4/10 | High | Guest and signed-in paths exist. Review integrity, handoff and recovery issues block release. F01–F04, F19. [Source](../../apps/public-web/src/lib/commerce/checkout-actions.ts) |
| [SHOP-006 · View order](../prds/storefront/shop-006-view-order.md) | Implemented | 6/10 | Medium | Orders are scoped through linked customers. Verify guest recovery, pagination and displayed order identity. [Source](../../apps/backend/src/api/store/community/account/route.ts) |
| [SHOP-007 · Fulfill order](../prds/storefront/shop-007-fulfill-order.md) | Framework | 5/10 | Low | Custom offline capture/refund are ledger operations. Standard Medusa fulfillment uses deployment configuration and needs end-to-end verification. [Source](../../apps/backend/src/modules/offline-payment/service.ts) |
| [SHOP-008 · Manage storefront content](../prds/storefront/shop-008-manage-storefront-content.md) | Implemented | 6/10 | Medium | Structured CMS content and explicit unavailable states. Verify publish, media persistence and cache behavior. [Source](../../apps/public-web/src/lib/cms/homepage.server.ts) |
| [SHOP-009 · Manage saved addresses](../prds/storefront/shop-009-manage-saved-addresses.md) | Implemented | 6/10 | Medium | Scoped account address operations. Verify cross-account access and stale mutations. [Source](../../apps/backend/src/api/store/community/account/route.ts) |
| [SHOP-010 · Browse inventory by product](../prds/storefront/shop-010-browse-inventory-by-product.md) | Implemented | 6/10 | Medium | Admin view groups by product and distinguishes stocked and reserved quantities. Verify paging and variant link gaps. [Source](../../apps/backend/src/admin/routes/inventory-by-product/page.tsx) |

### Swaps

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [SWAP-001 · Find matching collectors](../prds/swaps/swap-001-find-matching-collectors.md) | Gated | NR | High | Match calculation exists with visibility filtering. Verify matching quality once enabled. [Source](../../apps/api/app/services/swap_service.ts) |
| [SWAP-002 · Inspect a match](../prds/swaps/swap-002-inspect-a-match.md) | Gated | NR | Medium | Inspectable match data exists. Verify visibility and missing counterpart cases. [Source](../../apps/api/app/services/swap_service.ts) |
| [SWAP-003 · Propose a deal](../prds/swaps/swap-003-propose-a-deal.md) | Gated | NR | High | Deal proposal exists. Check active-deal uniqueness and atomic message creation. [Source](../../apps/api/app/controllers/swap_deals_controller.ts) |
| [SWAP-004 · Respond to a proposal](../prds/swaps/swap-004-respond-to-a-proposal.md) | Gated | NR | High | Acceptance lacks a participant check. F08. [Source](../../apps/api/app/controllers/swap_deals_controller.ts) |
| [SWAP-005 · Cancel or expire a deal](../prds/swaps/swap-005-cancel-or-expire-a-deal.md) | Planned | NR | Medium | No cancellation or expiration route found. [Source](../../apps/api/start/routes/v1/swaps.routes.ts) |
| [SWAP-006 · Arrange direct postage](../prds/swaps/swap-006-arrange-direct-postage.md) | Gated | NR | High | Direct postal path stores tracking. Photo persistence is a placeholder and transition checks are incomplete. F08. [Source](../../apps/api/app/controllers/swap_deals_controller.ts) |
| [SWAP-007 · Arrange an on-ground exchange](../prds/swaps/swap-007-arrange-an-on-ground-exchange.md) | Gated | NR | High | In-person completion flags exist. The server does not verify a scanned token in this handler. [Source](../../apps/api/app/controllers/swap_deals_controller.ts) |
| [SWAP-008 · Pay middleman fees](../prds/swaps/swap-008-pay-middleman-fees.md) | Planned | NR | Medium | No middleman fee flow found. [Source](../../apps/api/start/routes/v1/swaps.routes.ts) |
| [SWAP-009 · Send items to NextPull](../prds/swaps/swap-009-send-items-to-nextpull.md) | Planned | NR | Medium | No custody intake workflow found. [Source](../../apps/api/start/routes/v1/swaps.routes.ts) |
| [SWAP-010 · Verify items in custody](../prds/swaps/swap-010-verify-items-in-custody.md) | Planned | NR | Medium | No custody verification workflow found. [Source](../../apps/api/start/routes/v1/swaps.routes.ts) |
| [SWAP-011 · Forward verified items](../prds/swaps/swap-011-forward-verified-items.md) | Planned | NR | Medium | No custody forwarding workflow found. [Source](../../apps/api/start/routes/v1/swaps.routes.ts) |
| [SWAP-012 · Complete a swap](../prds/swaps/swap-012-complete-a-swap.md) | Gated | NR | High | Participant confirmations exist but need locking and transition validation. F08. [Source](../../apps/api/app/controllers/swap_deals_controller.ts) |
| [SWAP-013 · Report a swap issue](../prds/swaps/swap-013-report-a-swap-issue.md) | Planned | NR | Medium | No swap issue reporting route found. [Source](../../apps/api/start/routes/v1/swaps.routes.ts) |
| [SWAP-014 · Resolve a swap dispute](../prds/swaps/swap-014-resolve-a-swap-dispute.md) | Planned | NR | Medium | No dispute resolution route found. [Source](../../apps/api/start/routes/v1/swaps.routes.ts) |
| [SWAP-015 · Block a collector](../prds/swaps/swap-015-block-a-collector.md) | Partial | NR | Medium | Site-wide admin blocking exists. No member-controlled collector block path found. [Source](../../apps/api/app/controllers/admin_controller.ts) |
| [SWAP-016 · Review safety reports](../prds/swaps/swap-016-review-safety-reports.md) | Planned | NR | Medium | No swap safety report queue found. [Source](../../apps/api/start/routes/v1/swaps.routes.ts) |

### System behavior

| Scenario | State | Quality | Confidence | Source and upgrade |
| --- | --- | ---: | --- | --- |
| [SYS-001 · Handle unauthenticated request](../prds/system/sys-001-handle-401.md) | Implemented | 6/10 | Medium | Shared bootstrap handles unauthorized state. Verify expiry and redirect destinations. [Source](../../packages/react-query/src/session.tsx) |
| [SYS-002 · Handle forbidden action](../prds/system/sys-002-handle-403.md) | Partial | 5/10 | Medium | Protected and admin paths exist. Forbidden status semantics differ across handlers. [Source](../../apps/web/src/App.tsx) |
| [SYS-003 · Handle missing resource](../prds/system/sys-003-handle-404.md) | Partial | 5/10 | Medium | Specific product missing state exists. Consistency across apps needs checking. [Source](../../apps/public-web/src/lib/catalog/product-detail.server.ts) |
| [SYS-004 · Handle deleted or archived resource](../prds/system/sys-004-handle-gone-resource.md) | Planned | NR | Medium | No shared 410 behavior found in the reviewed routes. [Source](../../apps/api/start/routes/v1/index.ts) |
| [SYS-005 · Render loading state](../prds/system/sys-005-render-loading-state.md) | Implemented | 6/10 | Medium | Loading handling varies by route. Verify busy action semantics and assistive-tech announcements. [Source](../../apps/web/src/App.tsx) |
| [SYS-006 · Render empty result](../prds/system/sys-006-render-empty-state.md) | Implemented | 6/10 | Medium | Storefront sections have fallback states. Verify empty vs upstream failure across the two clients. [Source](../../apps/public-web/app/%28shared-layout%29/page.tsx) |
| [SYS-007 · Handle validation failure](../prds/system/sys-007-handle-validation-failure.md) | Implemented | 6/10 | Medium | Vine field validation and UI errors exist. Response shapes still differ. [Source](../../apps/api/app/controllers/auth_controller.ts) |
| [SYS-008 · Recover from API failure](../prds/system/sys-008-recover-api-failure.md) | Partial | 5/10 | Medium | Some recovery and mutation feedback exists. Checkout and downstream errors need structured recovery. F04. [Source](../../apps/web/src/App.tsx) |
| [SYS-010 · Display maintenance state](../prds/system/sys-010-display-maintenance.md) | Partial | 4/10 | Medium | Feature-unavailable responses exist. No shared maintenance mode found. [Source](../../apps/api/app/controllers/configs_controller.ts) |
| [SYS-011 · Degrade external dependency safely](../prds/system/sys-011-degrade-external-dependency.md) | Partial | 5/10 | Medium | Some fallbacks and timeouts exist. No consistent failure/deadline policy across services. F14. [Source](../../apps/public-web/src/lib/cms/homepage.server.ts) |
| [SYS-012 · Enforce rate limit](../prds/system/sys-012-enforce-rate-limit.md) | Partial | 4/10 | Medium | Guest OTP has explicit limits. Other surfaces lack a visible common request-limit policy. [Source](../../apps/api/app/services/checkout_guest_service.ts) |
| [SYS-013 · Resolve concurrency or stale client conflict](../prds/system/sys-013-resolve-concurrency-conflict.md) | Partial | 4/10 | High | Some callers send versions but the shared collection guard ignores them. Checkout also has a race. F02, F06. [Source](../../apps/api/app/services/collection_progress_service.ts) |
| [SYS-014 · View product landing page](../prds/system/sys-014-view-product-landing.md) | Implemented | 6/10 | Medium | Public homepage integrates CMS and commerce. Verify metadata, accessibility and failure behavior. [Source](../../apps/public-web/app/%28shared-layout%29/page.tsx) |

## Suggested verification sequence

1. Start with deterministic checks for checkout, stale collection edits, catalog import, review eligibility and swap authorization. Use existing suites and a dedicated test database.
2. Exercise signed-in and guest orders for each payment method, an out-of-stock change, a lost response after order creation, a delivery rejection and an InstaPay transfer before cart eligibility changes.
3. Test the actual release image against migrated staging services. Cover database trust, worker start, export cleanup, cache replacement, media persistence, restore, and the behavior before and after image promotion.
4. Run desktop and mobile keyboard checks, Arabic layout checks, and targeted load measurements for chat, storefront reads and large missing-list products.

**Verdict.** Prioritize F01–F11 before enabling the affected production paths. Fix install and CI gaps before broader refactors.

**Not checked.** No builds, lint, typechecks, tests, browser or load checks, dependency advisories, production configuration, cloud state or live transactions. This review changed only this report.
