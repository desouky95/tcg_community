# Deployment and database initialization

## UI Page Used
- N/A — shared guidance

## Backend API Route Used
- N/A — shared guidance

## Backend image

`infra/Dockerfile.backend` builds only `apps/backend` from the root workspace with the frozen pnpm lockfile. PostgreSQL and Redis remain external. Compose loads runtime configuration from the root `.env`; it adds no services, volumes, proxy, start command, or automatic migration.

Build: `docker compose -f infra/compose.yaml build backend`.

Migrate manually: `docker compose -f infra/compose.yaml run --rm backend pnpm exec medusa db:migrate`.

## Root Docker targets

Medusa product CSV imports upload directly from the admin browser to Spaces using a presigned PUT URL. The bucket CORS rule must include the full admin origin, including scheme and port (for development, `http://localhost:9000`), allow `PUT`, and allow the `Content-Type` request header. A hostname without a scheme does not match the browser origin. Keep CSV objects private; CORS does not replace signed upload authorization. On 2026-12-01, the `nextpullstorage` development Medusa rule was corrected from `localhost:9000` to `http://localhost:9000` and given the `Content-Type` allowed header; other bucket rules were preserved.

For saved API checklist exports, set `API_DRIVE_DISK=spaces` and the five `API_DO_SPACE_*` settings in `.env.example`. Give the API credentials access to read and write private objects in its environment's bucket. The API stores content-addressed workbooks under `checklist-exports/<checklist-id>/`. A bucket lifecycle rule on `checklist-exports/` can expire old copies. An expired current copy is regenerated on the next download. With `API_DRIVE_DISK=fs`, the endpoint generates and sends the workbook directly without writing it to local disk.

Build each image from the repository root with `docker build --target backend -t tcg-backend .`, replacing `backend` with `public-web`, `web`, `api`, or `cms` for the other targets. The images listen on ports 9000, 3000, 80, 3333, and 1337 respectively. Provide each app's runtime environment with an environment file or deployment secrets; databases and Redis are external. Run Medusa migrations separately before starting an updated service; Strapi runs its internal migrations on startup. Medusa also requires `BACKEND_VITE_CARD_CATALOG_URL` and `BACKEND_VITE_CARD_CATALOG_API_KEY` at runtime.

The storefront embeds public configuration at build time. Pass `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STRAPI_API_URL`, `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, `NEXT_PUBLIC_DEFAULT_REGION`, `NEXT_PUBLIC_APP_URL`, and `NEXT_PUBLIC_STOREFRONT_URL` (sitemap and legal canonical URLs) using `--build-arg` as needed. Collector web embeds `VITE_API_URL` and `VITE_PUBLIC_WEB_URL`; never pass secrets as Vite build arguments. Keep server-only tokens and secrets in runtime environment variables, not build arguments.

Mount persistent storage at `/app/public/uploads` for CMS uploads when using local file storage. Use external persistent storage for any CMS database or uploaded files required across deployments.

## Compose environments

Development uses the root `.env.dev`. Run `pnpm dev:all` to build and start the stack. Compose overrides native `NODE_ENV`, `HOST`, and `PORT`, plus internal service URLs (`PUBLIC_WEB_API_URL`, `API_MEDUSA_INTERNAL_URL`, `BACKEND_VITE_CARD_CATALOG_URL`, and `CMS_MEDUSA_BACKEND_URL`) for its network. Use localhost for browser-facing URLs. Databases and Redis run outside Dev Compose. Dev services share named `node_modules` volumes populated from the dev image. CMS uploads persist in a separate volume.

From the repository root, run `pnpm dev:exec <app> <command> [args...]` to execute a command in an already-running dev container, using its configured app working directory and environment. App names: `api`, `backend`, `cms`, `public-web`, and `web`. For example, `pnpm dev:exec cms sh` opens a shell, `pnpm dev:exec api node ace --help` lists Adonis commands, and `pnpm dev:exec public-web pnpm typecheck` runs the storefront typecheck. Use `pnpm dev:exec -T <app> <command>` when no terminal is available. Start the target service with `pnpm dev:all` first; this command does not create or start containers.

Dev Compose sets `PUBLIC_WEB_STRAPI_API_URL=http://cms:1337` for server-side CMS requests. Set `NEXT_PUBLIC_STRAPI_API_URL=http://localhost:1337` in `.env.dev` so the browser loads media through Strapi's published port. Other environments can leave `PUBLIC_WEB_STRAPI_API_URL` unset to use the public origin for both.

For PostgreSQL running on the Docker Desktop host, use `host.docker.internal` for `API_DB_HOST`, `CMS_DATABASE_HOST`, and the hostname in `BACKEND_DATABASE_URL`. If the local server runs without SSL, set `API_DB_SSL=false` and `CMS_DATABASE_SSL=false` in `.env.dev`, and set the Medusa URL query parameter `sslmode=disable`. If you use `CMS_DATABASE_URL`, update its hostname and SSL mode too. Apply env changes with `docker compose --env-file .env.dev -f infra/compose.dev.yaml up -d api backend cms`.

Medusa honors `sslmode=disable` in development for `host.docker.internal`, `localhost`, and `127.0.0.1`. To run migrations with the service stopped, use `docker compose -f infra/compose.dev.yaml run --rm --no-deps -T backend npx medusa db:migrate`. `pnpm migrate:dev` runs the Medusa and Adonis migrations in order with `.env.dev`.

After changing a dependency manifest or the lockfile, refresh the shared volumes for the default `tcg-dev` project. Use the actual project name in the filter if you run Compose with a different project name. The prune filter selects only unused dependency volumes for that project and preserves CMS uploads.

```sh
docker compose --env-file .env.dev -f infra/compose.dev.yaml down
docker volume prune --all --filter 'label=com.docker.compose.project=tcg-dev' --filter 'label=nextpull.dev.dependencies=true'
docker compose --env-file .env.dev -f infra/compose.dev.yaml up --build
```

Run `node ace migration:run` or other Ace commands from `apps/api`. Ace resolves the workspace root from the entry point and loads its `.env` before running the command. The same lookup works from the compiled API build inside the workspace. Injected environment variables take precedence. The API test runner still loads the root `.env.test` override after selecting the test environment. Test overrides must point to dedicated test services before integration tests are run.

Ace commands that boot Adonis validate mail settings along with the database settings. Set `API_MAIL_MAILER=resend`, `API_MAIL_FROM_NAME`, `API_MAIL_FROM_ADDRESS`, and `API_RESEND_API_KEY` in the root environment. The sender address must belong to a domain verified in Resend.

Dev Compose routes Adonis verification and Medusa order email to Mailpit. Run `pnpm dev:all` and open `http://localhost:8025`. Compose injects the mail settings and local sender addresses. Use a test signup or order to preview the result. Medusa development emails use `http://localhost:3000` for storefront links and assets and prefix subjects with `[DEV]`. Production Medusa uses the configured storefront origin.

Set `API_PUBLIC_WEB_URL` and `BACKEND_STOREFRONT_URL` to the HTTPS storefront origin for verification and order links. The App Platform bundle defaults both to its configured `STOREFRONT_DOMAIN`. Medusa's storefront cache refresh calls use `BACKEND_STOREFRONT_INTERNAL_URL` when it is set; dev Compose sets it to `http://public-web:3000`. Apply Adonis migration `1793200000000_add_user_email_verification.ts` before serving signup traffic. Deploy `/brand/next-pull-email-logo-white.png` to that origin for the email masthead.

Set `BACKEND_RESEND_API_KEY` and `BACKEND_ORDER_EMAIL_FROM` to enable Medusa order emails. The sender must belong to a domain verified in Resend. Marketing broadcasts use the same settings, but the key needs Full access because a Sending access key can't manage contacts. To record unsubscribes, add a Resend webhook for `contact.updated` that sends to `https://<MEDUSA_DOMAIN>/hooks/resend`, and set its signing secret as `BACKEND_RESEND_WEBHOOK_SECRET`. The webhook also needs `BACKEND_VITE_CARD_CATALOG_URL` and `BACKEND_NEXT_PULL_SERVICE_KEY` to reach Adonis. Standalone Medusa can use a durable `BACKEND_EVENTS_REDIS_URL` for retries across restarts. The single-container App Platform launcher overrides this setting with its ephemeral Redis, so replacing that container can lose pending events.

Direct API start, Medusa, CMS, and MCP scripts preload `../../.env` with Node's `--env-file-if-exists`. Storefront scripts instead use `--import ./load-root-env.mjs` to avoid passing that flag into Next.js worker `NODE_OPTIONS`, where Node rejects it. Missing root env files are expected in Docker builds. Deployed images use injected variables. Collector Vite uses the repository root as `envDir` and only exposes `VITE_*` variables to browsers. Mock API has no custom env reads. Run package scripts through `pnpm --filter <package> ...` from the repository root. Existing per-app env files are retained, but application settings now use root-prefixed names. Native framework controls such as `NODE_ENV`, `HOST`, and `PORT` remain unprefixed. Medusa Jest also resolves root env files.

## Single-container DigitalOcean App Platform deployment

### Outcome and scope

One published Node 24 image runs the existing Medusa, Next.js, AdonisJS, and Strapi production artifacts plus Nginx serving the collector SPA. The root Dockerfile reuses its existing per-app build stages and copies their outputs into a neutral Node 24 `bundle-runtime` through `all-apps` and `app-platform`; publishing separate intermediate images is unnecessary. Medusa is explicitly copied alongside the other apps, not inherited as the runtime base. The final command always launches the whole bundle. Dependency downloads use a manifest/lockfile-only `pnpm fetch` layer before source copying; production per-app installs use offline mode with BuildKit pnpm store caches. The dev install runs after copying only workspace manifests and creates `.agents/skills` for approved dependency skills; source is copied afterward, so source-only edits reuse the installed dependency layer. PostgreSQL and durable uploads remain external. The bundle runs its own temporary Redis on loopback port 6379. No cloud resources are created by this repository change.

### Requirements

GitHub Actions retains the existing Docker Hub publication flow on pushes to `main`: commit-SHA tags plus the rolling `latest` tag. Manual workflow dispatch defaults to build-only; set `publish_image` to true to publish both tags. Build-only runs do not need Docker Hub credentials and cannot update `latest` or trigger an image-based deployment. Existing secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` remain in use for publishing. Repository variable `DOCKERHUB_IMAGE` overrides the default `5715/nextpull`. Keep the current App Platform image connection and deployment mechanism; no registry migration or DigitalOcean API token is required. The workflow uses the existing Compose build definition and frozen workspace lockfile. It never runs database migrations.

The workflow removes unused SDKs and cached tools from the GitHub-hosted runner before the combined image build. The `Free disk space for Docker build` step reports available space before and after cleanup. If the build log ends mid-step, check the run summary annotations for `No space left on device`.

Set these GitHub repository variables before building: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STRAPI_API_URL`, `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, `NEXT_PUBLIC_DEFAULT_REGION`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_STOREFRONT_URL`, `VITE_API_URL`, `VITE_PUBLIC_WEB_URL`, and optionally `ADMIN_AUTH_TYPE` and `NEXT_PUBLIC_POSTHOG_KEY` (storefront errors and session replay; see SYS-008 before setting it). They are public build inputs. Private tokens must never be added as build arguments. A frontend URL change requires a new image; runtime variables cannot rewrite already-built browser JavaScript.

Copy `.env.example` to `.env` only if no root `.env` exists. Preserve existing credentials and signing keys. The root file is ignored by Git and excluded from image builds. Keep permissions at `0600`. Local production Compose reads this file; App Platform does not read repository env files, so import the runtime values into the component settings and mark credentials as encrypted secrets.

Applications read root variable names directly:

| Application | Configuration names |
| --- | --- |
| Adonis API | `API_APP_KEY`, `API_DB_HOST`, `API_SESSION_DRIVER`, and other `API_*` keys |
| Medusa | `BACKEND_DATABASE_URL`, `BACKEND_JWT_SECRET`, and other `BACKEND_*` keys |
| Strapi | `CMS_DATABASE_HOST`, `CMS_JWT_SECRET`, and other `CMS_*` keys |
| Next storefront server | `PUBLIC_WEB_API_URL` and other `PUBLIC_WEB_*` keys; build-time `NEXT_PUBLIC_GOOGLE_CLIENT_ID` equals `API_GOOGLE_CLIENT_ID` |
| Browser bundles | Existing `NEXT_PUBLIC_*` and `VITE_*` public names |
| Local MCP | `MCP_TCG_API_URL`, `MCP_MEDUSA_BACKEND_URL`, `MCP_MEDUSA_PUBLISHABLE_KEY`, `MCP_MEDUSA_REGION_ID` |

`infra/run-app.sh` filters other applications' namespaces but no longer strips prefixes. This is configuration isolation, not a security boundary between processes sharing one container and OS user. Medusa config bridges only framework-owned onboarding/MFA keys to their required native names. Strapi explicitly configures its JWT secret from `CMS_JWT_SECRET`. Adonis retains validation under the new `API_*` names. Native Node/Vite/framework controls keep their existing names; the production launcher fixes bind addresses and ports. Do not widen Vite's public prefix to include backend namespaces.

Integration values must agree: `NEXT_PUBLIC_GOOGLE_CLIENT_ID` equals `API_GOOGLE_CLIENT_ID`; `API_MEDUSA_SERVICE_KEY` equals `BACKEND_NEXT_PULL_SERVICE_KEY`; and the card catalog key used by Medusa must match `API_CARD_CATALOG_API_KEY`. Keep the CMS sync token aligned with the receiving Strapi integration. Configure public HTTPS origins, OAuth callbacks, and cookies for the chosen domains. Leave `API_SESSION_COOKIE_DOMAIN` empty for a host-only API cookie unless cross-subdomain cookies are explicitly needed.

"Continue with Next Pull" for Collector Disk is off until `API_OAUTH_CLIENT_ID`, `API_OAUTH_CLIENT_SECRET_HASH` and `API_OAUTH_REDIRECT_URIS` are set. Apply migration `1798700000000_create_oauth_provider_tables.ts` before deploying this API version, because deleting an account now clears those tables. Set only the SHA-256 hash of the secret here; the secret itself belongs in Collector Disk. The login return needs a session cookie that both the storefront and the API receive, so keep the shared `API_SESSION_COOKIE_DOMAIN`.

Set `PUBLIC_WEB_MEDUSA_CHECKOUT_KEY` and `BACKEND_MEDUSA_CHECKOUT_KEY` to the same dedicated secret in each environment before deploying checkout. Keep it out of browser build variables. Apply the Adonis guest checkout and OTP recovery migrations before enabling the updated storefront. Use a shared `API_SESSION_COOKIE_DOMAIN` for signed-in checkout across storefront and API subdomains. Guest checkout supports host-only cookies.

Internal server URLs use the same container's loopback network: `PUBLIC_WEB_API_URL=http://127.0.0.1:3333/api/v1`, `API_MEDUSA_INTERNAL_URL=http://127.0.0.1:9000`, `BACKEND_VITE_CARD_CATALOG_URL=http://127.0.0.1:3333/api/v1/internal/card-catalog`, and `CMS_MEDUSA_BACKEND_URL=http://127.0.0.1:9000`. Public browser URLs use HTTPS domains, never these loopback URLs. The bundle launcher sets both `BACKEND_REDIS_URL` and `BACKEND_EVENTS_REDIS_URL` to `redis://127.0.0.1:6379`, overriding stale deployment values. It starts Redis first, requires a successful PING before launching applications, and supervises Redis with the other processes. Medusa uses `BACKEND_REDIS_URL` as `projectConfig.redisUrl` for its session store; without it sessions live in an unbounded in-process MemoryStore. Port 6379 is bound to loopback only and is not exposed through Nginx.

### Initial deployment

1. Retain the existing Docker Hub secrets and repository setting. Configure public build variables and manually dispatch from a feature branch with `publish_image` disabled to validate the image build without publication. Push to `main` to publish both tags; manual dispatch can also publish both by enabling `publish_image`.
2. Use `.do/app.yaml` as a reference for the existing app: domains, port 8080, environment keys, and health check. Do not replace the existing app wholesale. Match its image repository to the workflow. For a new app, customize region and instance size; the 4 GB size is a starting allocation, not a measured capacity guarantee.
3. Add all runtime values from the root environment to the existing App Platform component before deploying. Retain its Docker Hub connection and registry credentials. Leave Run Command unset so the image command starts the entire bundle.
4. Set five distinct bare hostnames: `STOREFRONT_DOMAIN`, `COLLECTOR_DOMAIN`, `API_DOMAIN`, `MEDUSA_DOMAIN`, and `CMS_DOMAIN`. Register all five domains on the app. Follow DigitalOcean's DNS records and certificate verification instructions. Every domain routes to the same component; Nginx uses the incoming Host header.
5. Back up databases before deploying schema changes. Migrations are manual; App Platform has no migration job (a PRE_DEPLOY job stalled deploys without logs). After a release with schema changes goes live, open the `nextpull` component Console and run Medusa (`cd /app/.medusa/server && run-app BACKEND /app/node_modules/.bin/medusa db:migrate --skip-scripts`) then Adonis (`cd /srv/api && run-app API node ace.js migration:run --force`). Strapi runs its internal migrations on startup.

App Platform pulls the finished image; it does not rebuild it. The user reports that the existing deployment already pulls the image published by the old workflow; preserve that setup. The reference spec does not add the DOCR-only `deploy_on_push` setting to a Docker Hub source. Deploys are manual: after the workflow pushes `5715/nextpull:<commit SHA>`, set that SHA as the service image tag in App Platform, then deploy. Do not add a GitHub source to the same component. Use a SHA tag when pinning a release or rolling back. Schema compatibility still determines whether an image rollback is safe.

The existing Bash supervisor and Tini start Redis, all four servers, the readiness service, and Nginx. Any child exit stops the group with a failure status so App Platform can restart it. Shutdown signals reach each process group. Medusa, storefront, API, and CMS output is streamed to container logs with `[MEDUSA]`, `[STOREFRONT]`, `[API]`, and `[CMS]` line prefixes. All apps share memory, CPU, deployments, and scaling. Nginx exposes port 8080; internal app ports are 3000, 3333, 9000, and 1337. The default App Platform domain serves the storefront. Forwarded HTTPS assumes DigitalOcean terminates TLS.

### Local production commands

```bash
docker compose --env-file .env -f infra/compose.build.yaml build bundle
docker compose --env-file .env -f infra/compose.prod.yaml up -d
```

Set `APP_IMAGE` to the desired registry image/tag first. To use a published image, run `pull` before `up`. Local production Compose keeps CMS uploads in a named volume; this volume is not available on App Platform.

From a workspace checkout, `pnpm migrate:prod` runs Medusa, then Adonis migrations against the root `.env` without Docker. It passes `--skip-scripts`, so Medusa migration scripts in `apps/backend/src/migration-scripts` (initial seed, region store policies, product availability types) do not run. For one-off migrations using the same isolated variables inside the bundle image:

```bash
docker compose --env-file .env -f infra/compose.prod.yaml run --rm --workdir /app/.medusa/server bundle /usr/local/bin/run-app BACKEND /app/node_modules/.bin/medusa db:migrate
docker compose --env-file .env -f infra/compose.prod.yaml run --rm --workdir /srv/api bundle /usr/local/bin/run-app API node ace migration:run --force
```

Inside an App Platform console use the corresponding `run-app` command from the same working directory. Do not run migrations concurrently on multiple instances. Prefer the console over `pnpm migrate:prod` from a workstation: Medusa opens many connections at once, and a lossy local network makes random modules fail with `Timeout acquiring a connection`.

### Storage and database limitations

App Platform container filesystems are ephemeral. External PostgreSQL must be reachable from the component; do not use Compose service names or localhost for it. Bundle Redis runs without snapshots or AOF persistence: replacement/restart loses sessions, cache, queued events, and locks stored there. Keep one App Platform instance; independent container-local Redis instances cannot coordinate shared jobs or locks. Move Redis to durable external infrastructure before scaling or requiring retained queued jobs. Standalone app images and development Compose still require their own reachable Redis. Configure external upload storage before relying on uploaded files. Current API `DRIVE_DISK=fs` and default Strapi local uploads do not survive replacement. The bundle starts the Adonis default and scraper queue workers when `API_QUEUE_DRIVER=database`.

Strapi exits when PostgreSQL refuses a connection at boot, for example with `sorry, too many clients already`. The launcher starts Strapi up to five times, waiting 5, 10, 15 and 20 seconds between attempts, when it exits with status 1 within 120 seconds of starting. The other apps keep running meanwhile and `/healthz` returns 503. After the fifth failure, or on any later crash, the container stops as before.

The current Medusa PostgreSQL connection enables TLS with certificate verification disabled. Adonis database configuration has no TLS option; a managed PostgreSQL connection requiring TLS needs a separate application configuration change. Strapi already accepts database TLS/CA variables. Root environment migration does not resolve those existing database limitations.

### Acceptance and verification

Static checks cover shell and JavaScript syntax, Compose configuration, environment-key uniqueness, and diff whitespace. The root-name migration passed typechecks for API, Medusa, CMS, storefront, collector, and MCP; a configuration self-check confirmed namespace filtering keeps original root names. Application tests were not run for that migration. The focused `infra/verify-bundle.py` check uses the actual `bundle-runtime` image and launcher with fixture HTTP servers, not production applications or credentials. Run `docker build --target bundle-runtime -t tcg-bundle-runtime:audit .` followed by `python3 infra/verify-bundle.py` to verify routing, readiness failure/recovery, crashes, and shutdown. Verified locally on Linux ARM64: the shared runtime image builds; all five hostname routes pass; an unresponsive app makes readiness return 503 and recovery restores 200; each of the four server exits and Nginx exit stop the container with status 1; graceful shutdown exits 0 and terminates descendant processes. These checks use fixtures, so a full application image build, registry publication, migrations, and cloud deployment remain separate verification steps.

After deployment, visit all five domains and verify the intended application, authentication redirects, CORS, and API access. Inspect logs for all four servers. `/healthz` proxies to a loopback-only readiness service on port 8081. It checks storefront `/`, API `/`, Medusa `/health`, and Strapi `/_health` concurrently with three-second deadlines. A Redis PING with a two-second timeout is also required. Connection failures, timeouts, and HTTP 5xx produce 503; responding 4xx are accepted because the API root may legitimately return 404. This checks HTTP responsiveness, not database correctness or authenticated business flows. Confirm those separately before accepting production traffic. Check external storage persistence across a replacement deployment.

References: [DigitalOcean app specification](https://docs.digitalocean.com/products/app-platform/reference/app-spec/) and [domain setup](https://docs.digitalocean.com/products/app-platform/how-to/manage-domains/).

The Redis addition was checked for shell/JavaScript/Python syntax and Compose validity. The fixture script now includes Redis startup and exit assertions; it has not been rerun for this change. Previous lifecycle results above predate bundled Redis.

## Related Files
- apps/api/start/env.ts
- apps/api/package.json
- apps/backend/medusa-config.ts
- apps/backend/package.json
- apps/cms/config
- apps/cms/package.json
- apps/public-web/load-root-env.mjs
- apps/public-web/package.json
- apps/mcp/package.json
- apps/mcp/README.md
- apps/web/vite.config.ts
- .env.example
- .do/app.yaml
- infra/run-app.sh
- infra/bundle-readiness.mjs
- infra/verify-bundle.py
- infra/start-app-platform.sh
- infra/nginx.app-platform.conf.template
- .github/workflows/deploy.yml
- Dockerfile
- infra/compose.dev.yaml
- infra/compose.prod.yaml
- infra/compose.build.yaml
- infra/nginx.bundle.conf
- .dockerignore
- infra/.gitignore
- infra/nginx.web.conf
- docs/deployment/07-collector-frontend.md
- infra/Dockerfile.backend
- infra/compose.yaml
- docs/prds/README.md
- AGENTS.md

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.


## Audit rollout

Apply Adonis migrations `1794100000000_add_privacy_export_payload` and `1794200000000_add_scrape_job_snapshot` before starting the updated bundle. Existing queue tables are reused. Medusa and Strapi need no new migration. Dev Compose runs both queue consumers alongside Adonis. For native development with the database driver, run `node ace.js queue:work --queue=default,scraper --concurrency=1` from `apps/api`.

Database connections are unchanged. Deploy the storefront and Medusa together for the reviewed checkout route.
