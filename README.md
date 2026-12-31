# Internal Operations MFE

Internal application micro-frontend package that:

- implements `@dotcomrow/shell-contract` v1 (`module.contract.json`)
- requires the shell contract runtime and fails closed when a required capability is unavailable
- builds to a single browser JS file (`dist/mfe-internal-operations.js`)
- provides Directus seed data for `cms_modules`
- demonstrates shell-owned async communication through GraphQL, durable synchronization, Kafka-backed operations, and manifest-allowlisted realtime events

## Quick Start

```bash
npm install
npm run dev
```

Local preview URL:

- `http://localhost:4173/preview/` (default)

Build production artifact:

```bash
npm run build
```

Build output:

- `dist/mfe-internal-operations.js` (single-file bundle)
- `dist/mfe-internal-operations.js.map`
- `dist/module.definition.json`
- `dist/module.contract.json`

Rendering and asynchronous data-loading conventions are documented in
[`RENDERING_ARCHITECTURE.md`](./RENDERING_ARCHITECTURE.md). New views and MFEs should use its request-generation, change-detection, view-invalidation, and keyed-region patterns instead of rebuilding a page for every network response.

## Shell Contract Integration

The published bundle is contract-only. Its supported public integration surface is:

- `contractModuleDefinition`
- `createContractModuleDefinition()`
- `contractModuleManifest`

The shell resolves that export from `InternalOperationsMfeBundle` using `module.contract.json`. The MFE does not register `SuncoastMfeRegistry`, expose build-info globals, read shell globals or browser token storage, or provide the former `CmsModuleDefinition` mount adapter.

All manifest capabilities are required. Mounting fails before rendering when any required capability is missing. Runtime service failures are returned to the caller and are never replayed through another transport.

- `runtime.services.auth` is the only identity source. Snapshots are token-free, and authorization-sensitive backend operations remain server-authorized.
- `runtime.services.http` owns module-registry and VM-statistics requests through named targets. Auth Gateway App Registry operations also use the module-registry target. Module publish/promote remains synchronous because the registry requires an end-user Google/Keycloak identity; user bearer tokens are never copied into Kafka messages.
- `runtime.services.graphql` owns platform-management, VM-statistics, runtime-status, billing, and notification reads through `platform-graphql`.
- `runtime.services.preferences` stores account-scoped preferences under `applications.internal`; the legacy shell-storage record is migrated on first use.
- `runtime.services.storage` persists device-local view and application configuration; there are no `localStorage` reads or dual-writes.
- `runtime.services.notifications` owns the service worker, browser-push registration, subscription persistence, and keep-alive.
- `runtime.services.toasts` owns transient in-application feedback, offline status, stacking, timing, actions, accessibility, and lifecycle cleanup. The MFE does not render a local toast or update banner.
- `runtime.services.device`, `navigation`, `network`, `cache`, `updates`, `sync`, `operations`, and `realtime` own their respective lifecycle behavior. The PWA Sync function exercises durable read and idempotent-write replay, retry exhaustion, conflicts, cancellation, deduplication, and a harmless foreground-only destructive simulation. Cross-service administrative commands use the operations service instead of the offline replay queue.

The synchronization manifest allowlist declares three probe operation types. Queue records are scoped to the current app, site, release channel, module, and authenticated subject. They contain no credentials; the shell reacquires credentials at execution time and purges pending work when identity changes.

The PWA Operations function declares three bounded backend probes plus durable app-deploy, app-destroy, notification-queue, and runtime-canary routes. The shell owns GraphQL authentication and policy enforcement, persists each request through the transactional outbox, publishes it to Kafka, observes the filtered multi-operation stream, restores cursor-paginated history, and exposes only server-authorized lifecycle actions. Requests carry resource references, correlation and idempotency keys, searchable route tags, and seven-day result-retention policy; they never carry service credentials. Request, result, and progress schemas are packaged with the published MFE.

The PWA Realtime function connects only through `runtime.services.realtime`. Its manifest allowlist permits the `platform-graphql` target, `graphql-ws` transport, and `InternalRealtimeProbe` operation; undeclared combinations fail closed. The shell multiplexes that logical subscription with queries, mutations, statuses, and durable-operation streams over its shared authenticated GraphQL WebSocket. The MFE receives parsed event payloads but no endpoint or transport credentials.

The production build runs `validate:bundle`, which rejects legacy registry globals, shell/auth globals, browser token storage, direct service-worker registration, direct push subscription, and compatibility telemetry markers if any survive bundling.

GitHub Packages requires npm authentication even when this package is public. For local development, authenticate npm with a GitHub token that has `read:packages`; GitHub Actions uses its repository `GITHUB_TOKEN` with `packages: read`.

```bash
npm login --scope=@dotcomrow --auth-type=legacy --registry=https://npm.pkg.github.com
npm ci
```

## GraphQL Runtime Configuration

GraphQL endpoints and credentials are shell-owned. The MFE sends documents, variables, timeout, and cache policy to the named `platform-graphql` target. It never receives a bearer token, performs token exchange, or retries through `fetch`.

Build identity is available through `contractModuleDefinition.manifest.identity` and the module health response. No build metadata is written to global variables.

Local development must use a contract-v1 host or test harness that supplies every capability declared as required in `module.contract.json`. Calling the preview mount without a complete `ShellRuntimeV1` intentionally fails.

Local build configuration:

1. Copy `.env.local.example` to `.env.local`
2. Set optional preview auth values
3. Run `npm run dev`

Supported env vars:

- `MFE_PREVIEW_AUTH_GATEWAY_URL` (preview login gateway, usually `https://login.suncoast.systems`)
- `MFE_PREVIEW_AUTH_APP_SLUG` (registered app slug in auth-gateway, for example `example-mfe-dev` for local/preview and `example-mfe-prod` for production)
- `MFE_PREVIEW_AUTH_CODE_PARAM` (query key returned by gateway callback, default `gateway_code`)
- `MFE_PREVIEW_PORT` (dev only)
- `MFE_PREVIEW_VM_STATS_BASE_URL` (optional, e.g. `http://localhost:8787/vm-stats` or `https://vm-stats.internal/vm-stats`)
- `MFE_PREVIEW_VM_STATS_SYSTEMS_PATH` (optional override for systems endpoint path, default `/stats/systems`)
- `MFE_PREVIEW_VM_STATS_SNAPSHOT_PATH` (optional override for snapshot endpoint path, default `/stats/snapshot`)
- `MFE_PREVIEW_CLOUD_BILLING_GRAPHQL_ENDPOINT` (optional override for billing Hasura GraphQL endpoint, default `/graphql`)
- `MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_NAME` (optional override for billing Hasura action field)
- `MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_CANDIDATES` (optional comma-separated action field candidates)
- `MFE_PREVIEW_CLOUD_BILLING_SERVICES` (optional comma-separated billing service IDs to show)

## Local Preview Login

The local preview page (`/preview/`) now includes a login helper that uses the shared auth-gateway flow:

1. Fill `Auth Gateway URL` and `Auth App Slug` (or set `MFE_PREVIEW_AUTH_*` env vars).
2. Click `Login` on the preview page.
3. Gateway returns to `/preview/` with a one-time code (`gateway_code` by default).
4. Preview exchanges that code at `/v1/auth/exchange` and auto-fills `Auth Token`.
   - Preview requests Hasura claims (`request_hasura_claims: true`), and gateway resolves audience server-side.
5. Click `Apply / Remount` to use that token for GraphQL HTTP/WS requests.

If your auth provider returns `access_token` in URL hash (implicit flow), the preview page will capture that too.

## What This MFE Does

- Module key: `mfe-internal-operations`
- Renders internal operations views for system status, runtime canaries, auth gateway apps, MFE management, and cloud billing.
- Shows normalized billing data for configured platform cloud services.
- Emits module events

## Cloud Billing Backend

The backend service lives in the sibling Kubernetes workspace:

- `../k8s-cms/cloud-billing-service`
- `../k8s-cms/manifests/74-cloud-billing-service.yaml`
- `../k8s-cms/docs/cloud-billing-service-openapi.yaml`

The backend exposes REST endpoints such as `GET /billing/summary` and `GET /healthz` for service health and internal checks. The MFE runtime consumes the generated Hasura action, normally `gravitee_cloud_billing_api_hasurafetchcloudbilling`, through `/graphql`.

Configuration is provided to the Kubernetes service through `BILLING_SERVICES_JSON` in the `cloud-billing-service-config` ConfigMap and supports AWS Cost Explorer, Azure Cost Management Query, GCP Cloud Billing export in BigQuery, OCI Usage API, and mock local data.

The service returns a normalized response with `totals`, `providerTotals`, `services`, `breakdown`, `budgetMonthly`, `forecastCost`, and `status` fields. Keep provider credentials in the backend environment; the browser only receives normalized billing output.

## Directus Setup

1. Host `dist/mfe-internal-operations.js` at a URL reachable by your shell runtime.
2. Create/update a `cms_modules` record using `directus/cms-module.seed.json`.
3. In a `cms_block_module` block, choose module key `mfe-internal-operations`.
4. Use `directus/cms-block-module.props.example.json` as your `props_json` baseline.
5. Set:
   - optional module access controls:
     - `secured` (when true, require sign-in before module renders)
     - `requiredRole` (optional role required to use this MFE; when missing, module is hidden)
     - `hideWhenUnauthorized` (optional; hide instead of showing denied message for non-role access failures)
     - `unauthorizedMessage` (optional denied message when not hidden)
     - when `requiredRole` is set, the module also forwards that role into async request metadata so backend policy can reject unauthorized API requests
   - configure shell target bindings for `module-registry`, `vm-statistics`, and `platform-graphql`; do not place endpoints or credentials in module props
   - optional VM-statistics action names, sections, and request timeouts; authentication and token exchange remain shell-owned
  - optional `cloudBilling` config for the billing view:
    - `cloudBilling.graphqlEndpoint` (defaults to the shell Hasura `/graphql` endpoint)
    - `cloudBilling.hasuraActionName` (optional override)
    - `cloudBilling.hasuraActionCandidates` (defaults to the generated Gravitee cloud billing actions)
    - `cloudBilling.baseUrl` and `cloudBilling.summaryPath` are descriptive configuration only; runtime billing reads use the shell GraphQL target
    - `cloudBilling.services` (optional service ID allowlist; empty means all backend-configured services)
    - `cloudBilling.currency`
    - `cloudBilling.lookbackDays`
    - `cloudBilling.requestTimeoutMs`
    - `cloudBilling.allowLocalFallback`
  - optional `platformManagement` config for the Organization Management view:
    - `platformManagement.graphqlEndpoint` (defaults to the shell Hasura `/graphql` endpoint)
    - `platformManagement.defaultDomain`
    - `platformManagement.defaultCloudProvider`
    - `platformManagement.defaultDeploymentStrategy`
    - `platformManagement.defaultTemplateSourceRepo` (optional; leave blank unless there is a real app repo default)
    - `platformManagement.defaultTemplateRef` (defaults to the prod deploy ref)
    - `platformManagement.productionHostnamePattern`
    - `platformManagement.previewHostnamePattern`
    - `platformManagement.requestTimeoutMs`

The Organization Management view uses Hasura actions for immediate Directus registry writes. Creating or saving an app then submits a resource-bound Kafka operation that invokes the platform deploy service; destroy uses a separately declared destructive operation and explicit confirmation. The GitHub repo field must point at the existing app repository to deploy, not a starter repository. Use the secondary save-only button when the Directus metadata should change without launching a deployment. Destroy resources before deleting a registry row; row deletion is disabled for apps that are still deployed, deploying, destroying, or failed. Use the Deploy secrets dialog to load and update the Terraform Cloud, Cloudflare, and GitHub source credentials in Vault; GitHub source access can use a token or GitHub App credentials. Auth-gateway admin access uses the existing internal Vault secret. While operations are active, the view polls `platform_app_operations` and `platform_app_operation_steps` to show the downstream deployment workflow after the durable command has been accepted. Active operation cards and app rows expose a confirmed **Cancel update** action. Cancellation records the operation as `canceled`, releases the app deployment lock, and lets the runner cooperatively stop Terraform work; review the resulting infrastructure state before starting the replacement update.

## Communications Studio

The Communications view stores templates, themes, sender profiles, schedules,
and campaign configuration in Directus while credentials remain in Vault. The
template editor provides reusable content blocks, direct text editing,
drag/reorder/duplicate controls, undo/redo, theme controls, sample data, and
server-compiled previews for desktop email, mobile email, browser push, and SMS.
The preview warning panel checks missing subjects, unsafe or incomplete links,
image alternative text, newsletter unsubscribe placeholders, and SMS segment
length. Sender and campaign forms configure non-secret delivery behavior only;
bulk audience execution remains gated until the reviewed campaign dispatcher
and signed unsubscribe flow are available.

`async.requestChannel`, `async.responseChannel`, and `async.correlationIdPath` are consumed by this example MFE and injected into submit/stream template variables and emitted events.

## Automated Registry Publish (No Directus/GitOps PR Required)

`publish.yml` now publishes module artifacts directly to the module registry service `POST /v1/modules/publish` using multipart upload.

1. Add repository variable(s) or secret(s):
   - `MODULE_REGISTRY_SERVICE_URL_PREVIEW`
   - `MODULE_REGISTRY_SERVICE_URL_PROD`
   - optional legacy fallback: `MODULE_REGISTRY_SERVICE_URL`
2. Add repository secrets for module registry publish API auth:
   - `MODULE_REGISTRY_SERVICE_GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `MODULE_REGISTRY_SERVICE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`
   - `MODULE_REGISTRY_SERVICE_GOOGLE_TOKEN_AUDIENCE`
3. Optional repository variable:
   - `MODULE_REGISTRY_SERVICE_PUBLISH_PATH` (default `/v1/modules/publish`)
4. Publish tag `v*` (or run Publish workflow manually).
5. Workflow will:
   - build artifacts
   - run `npm run publish:registry` to generate `dist/module.publish.json`
   - run `npm run notify:catalog` to upload `dist/mfe-internal-operations.js` and `dist/module.publish.json` to the registry service
   - attach release artifacts in GitHub

`publish:registry` writes metadata in `dist/module.publish.json`:

- `module_version`
- `published_at`
- `release.tag`
- `release.sha`
- `bundle.sha256`
- full `definition` + `seed` documents

Module registry service endpoint called by workflow:

- `POST <resolved-service-url><MODULE_REGISTRY_SERVICE_PUBLISH_PATH>`
- Default path: `/v1/modules/publish`
- Channel defaults:
  - all publishes use `preview` (tag and manual)
- Service URL selection:
  - `registry_target=preview` (default): targets `MODULE_REGISTRY_SERVICE_URL_PREVIEW` (fallback `MODULE_REGISTRY_SERVICE_URL`)
  - `registry_target=production`: targets `MODULE_REGISTRY_SERVICE_URL_PROD` (fallback `MODULE_REGISTRY_SERVICE_URL`)

## Important Runtime Note

This MFE requires a shell implementing `@dotcomrow/shell-contract` protocol 1.3 or newer. The shell loads `module.contract.json`, resolves `contractModuleDefinition` from `InternalOperationsMfeBundle`, verifies every required capability, and mounts the returned module instance. Administrative data remains network-only, while cache invalidation uses the shell-owned, identity-scoped cache boundary. There is no legacy mounting surface.

The MFE consumes the shell-owned update lifecycle end to end. It checks on mount, renders checking/downloading/ready/failed/activating states, prepares a waiting worker before activation, supports session deferral, and relies on the shell navigation dirty-state boundary to block activation during administrative work.

## Scripts

- `npm run clean` - remove `dist`
- `npm run clean:dev` - remove `dev-dist`
- `npm run typecheck` - TS type check
- `npm run validate:contract` - validate the contract-only manifest, required capabilities, schema identity, and entrypoint
- `npm run validate:bundle` - reject legacy runtime markers in the built bundle
- `npm run build` - compile the single JS bundle and copy both module manifests
- `npm run dev` - local preview server with live rebuild + preview harness
- `npm run publish:registry` - generate local publish manifest from built artifacts
- `npm run notify:catalog` - upload built bundle + publish manifest to module registry API
## GitHub Actions

Workflows included:

- `.github/workflows/ci.yml`
  - runs typecheck/build on push + PR
  - uploads dist artifacts
- `.github/workflows/publish.yml`
  - runs on `v*` tags or manual dispatch
  - manual inputs:
    - `build_mode` (`production`/`local`)
    - `registry_target` (`preview`/`production`, default `preview`)
  - builds bundle + publish metadata
  - uploads artifacts
  - creates a GitHub Release for tag pushes

Secrets expected by publish workflow:

- `MODULE_REGISTRY_SERVICE_GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `MODULE_REGISTRY_SERVICE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`
- `MODULE_REGISTRY_SERVICE_GOOGLE_TOKEN_AUDIENCE`

Repository variables used by publish workflow:

- `MODULE_REGISTRY_SERVICE_URL_PREVIEW`
- `MODULE_REGISTRY_SERVICE_URL_PROD`
- `MODULE_REGISTRY_SERVICE_URL` (legacy fallback)
- `MODULE_REGISTRY_SERVICE_PUBLISH_PATH` (optional, default `/v1/modules/publish`)

## License

Original work in this repository is licensed under the
[GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`).
Third-party materials and files with separate license notices retain their own terms.
