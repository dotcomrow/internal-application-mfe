# Suncoast Internal Flutter app

Internal owns its Flutter entry point, feature packages, command definitions,
platform projects, and store profiles in this directory. Its entry point passes
its profile and module registry to the shared Flutter shell in
[cloudflare-shell-template-app](https://github.com/dotcomrow/cloudflare-shell-template-app).
The same Internal source builds for web, Android, iOS, macOS, and Windows.
The legacy browser client remains available on the root route during migration.

The standalone app CI checks out the shared shell commit in
`shared-shell-revision` with the Contents-read-only
`SUNCOAST_SHARED_SHELL_READ_TOKEN` secret. For a local build, check out that
commit in a separate directory and run `bash scripts/stage-shared-flutter.sh /path/to/shell`
from this repository. The staging script copies only the shared Flutter SDK and
the shared Android reply library. App build metadata records the selected app
commit when the deployment executor checks out the app from `prod`.

## Add an Internal feature

1. Build the screens in a package under `packages/`. Use the
   `suncoast_module_contract` service interface for GraphQL.
2. Add the package to this app's dependencies and register its stable ID in
   `lib/compiled_modules.dart`.
3. Enable the module in the environment's Directus configuration.
4. Build Internal for the intended platform. An Internal feature change does
   not require edits to the shared Flutter package.

## Suncoast theme and feature designs

Use the `suncoast_ui` package for Flutter apps. Its light and dark themes,
page spacing, status chips, and confirmations are the shared defaults.
They use the blue accent and neutral surfaces already present in Internal
and Signal. The Directus-rendered public website keeps its web theme.

An app can pass its own color scheme, text theme, card shape, and page layout
to `suncoastTheme`, or install a complete light and dark theme in
`SuncoastApp`. A feature can use custom widgets and layouts from a designer
while sharing the app's navigation, sign-in, and service contracts. Review
designer-supplied screens at phone and desktop sizes, with large text and
both brightness settings. Keep platform integrations behind the shell
when using the same feature package on web and installed devices.

## Internal Apps controls

Deployment controls start or cancel a managed app deployment through the
existing platform operations. They watch the Kafka receipt over the shared
GraphQL WebSocket and refresh deployment status while the controls are open.
Native releases shows the reviewed Preview and Production targets for each app.
Build test releases starts a TestFlight upload, a signed Android bundle, and a
Windows build for the selected environment when those targets are configured.
Build and publish Production builds and uploads the selected app's Production
targets. Apple uploads go to App Store Connect for review and release. Android
uses the public Google Play track for opted-in apps and shows the resolved
track in the confirmation. Windows ZIPs are downloadable from build history.

MFEs can publish a managed GitHub workflow to Preview in the production
registry. Roll out updates the exact version in Directus. Include Production
first promotes that registry version and then updates both channels.

## Internal browser cutover

The legacy Internal app is the reference for feature coverage. Keep its root
route during the migration and exercise the Flutter client at `/flutter/`.

| Area | Available in Flutter | Remaining cutover work |
| --- | --- | --- |
| Apps | App inventory, draft creation and editing, deploy/update/cancel, deployment history and step diagnostics, and native Preview and Production build and release controls. | Port retirement and authentication registration and reconciliation. Compare run links, structured operation output, and release scopes. |
| Organization | Organization creation and editing with defaults used by the Apps draft form, plus Deployment secrets. | Compare platform defaults and their effect on newly created apps against the legacy forms. |
| Runtime | Canary summary, latest run details and steps, manual runs, and operation receipt recovery. | Compare summary counts, ordering, disabled checks, and error states against live legacy results. |
| Overview | Apps, Runtime, and Systems totals and recent deployments. | Port internal and external account totals, MFE counts by channel, registry activity, and quick links. |
| Systems | Host health, storage, hardware, ports, running/all service filters, top processes, and today/all-date filters for log inventories, log files, and service journals. | Port diagnostic history and compare collector details, per-service process metrics, and log controls with the legacy views. |
| Auth | Registration inventory and details from the production registry. | Port account management and the remaining registration lifecycle, including production workflows with their existing access controls. |
| MFEs | Inventory, release history, version details, and authorized promotion. | Compare the release metadata and links with the legacy view. Verify production promotion in Internal prod. Both Internal Preview and Internal Production use the production registry, including both MFE release channels. The separate registry preview deployment is UI-development-only. |
| Billing | Provider and service spending, forecast, monthly budget, costs by component, and report filters. | Enable `internal.billing` in Directus and compare live reports with the legacy view. Reporting filters apply while the screen is open. |
| Billing pages | Environment-scoped offer list and editor, subscription plans, fulfillment rules and dry preview, and Stripe setup. | Enable `internal.billing-pages` in each app’s Directus module configuration. Verify offer creation and editing on Flutter web and an installed phone using a Preview draft. Verify production reads separately. |
| Notifications | | Port delivery tests and notification administration. Verify actionable notifications on installed clients. |
| Communications | Search, edit, publish, and archive templates, set template versions, edit structured email content, and render delivery samples. Manage sender profiles and save campaign schedules with an explicit time zone, template, sender, audience, and recurrence. Visual email previews show image alternative text. | Verify saved settings in both environments. Campaign dispatch and delivery need separate verification. Port advanced data, options, assets, stylesheets, and metadata. Match the legacy theme controls, drag and drop, layout undo/redo, and automatic delivery previews. Compare channel preview styling and SMS character counts. |
| Preferences | | Port Internal preferences. Device management lives in the Keycloak profile. |
| Operations Lab | Run Echo success, delayed cancellation, and expected failure probes. View live operation receipts, history, and results. | Add `internal.operations` to the Directus module configuration after deployment and verify an Echo trace on an installed device. |
| Sync Lab and Realtime Lab | | Port the existing sync and realtime diagnostics. |

Track shared device capabilities in the [shell parity inventory](https://github.com/dotcomrow/cloudflare-shell-template-app/blob/prod/docs/flutter-shell-parity.md).
During each screen migration, record reusable behavior there and keep business
rules, forms, and operation definitions in Internal. Relevant examples include
shared notification delivery, secure device storage, connectivity, and resuming
pending operations after the app closes.

Before changing the default browser route, verify individual workflows on
every page, including the pages already available in Flutter, with the same
roles in Internal Preview on phone and desktop layouts. Verify bookmarks,
Google sign-in return paths, shared GraphQL operations, and unfinished work
after reconnecting. Keep the previous release available for rollback during
the preview cutover. Remove the legacy frontend after the default Flutter
route and the production deployment are verified.

## Versioned Directus configuration

In Directus Content Items, publish `native-modules-v1` for the site's existing
site key and release channel with translation disabled. For Internal Preview
use `internal` and `preview`. Its Content JSON contains a version number and a
list of compiled module IDs and labels. The shared shell serves the validated
document at `/.well-known/suncoast-modules.json` on each configured app hostname.
A failed or incompatible read uses the bundled navigation. Configuration
contains display data and must never contain executable code or credentials.
Keep module IDs and existing GraphQL contracts stable for installed clients.

Images are optional entries in the same Directus record. Upload the file in
Directus Files, then configure an image slot with its file UUID and alternative
text. For example, the shared sign-in screen reads
`images.sign-in-logo` with the fields `file_id` and `alt`. The app loads the
selected file through the same app hostname's `/assets/<UUID>` route. Each
site and release channel can choose its own files. Existing clients ignore
image slots they do not support. Store launcher images need to be packaged
from Directus assets when the corresponding build workflow supports it.


## Build and test

Use Flutter 3.50.3. Run `flutter pub get --enforce-lockfile`, `flutter analyze`,
and `flutter test` from this directory. The required Native compatibility check
runs these checks and builds all five targets. Run **Native client checks**
manually to retain build artifacts for all five targets in one run. It produces
a web build, unsigned Android bundle, iOS simulator build, macOS debug app,
and a Windows release executable with its dependencies. Use the appropriate
store workflow for signing and publication.

For a managed browser deployment, add `"web": {"client": "flutter"}` to the
app's `store/<channel>.json` profile. The existing `flutter` section supplies
its display name. The
deploy executor supplies the app origin, gateway origin, and gateway app slug
from the app's deployment configuration. Preview and production profiles
opt in independently. Internal Preview is the first enabled profile.

The shared deployment builds Flutter after OpenNext and serves it at
`/flutter/` on the configured app origin using the existing same-origin
GraphQL WebSocket proxy. That path receives the Google callback and validates
the state saved in the current browser tab. The original browser app keeps
its root route during migration.

The Google Play workflow's `managed` client reads the reviewed
`store/<channel>.json` profile. Set `android.client` to `flutter` and provide
the name, app hostname and gateway settings in `flutter`. The Android package ID
comes from the same profile the signing job uses. The build uses these settings
for the compiled client and Android sign-in association. The Android workflow compiles this app workspace. Internal Preview is the
first enabled Flutter profile.

The build retains the existing Play package and monotonic version codes. The
preview publisher uses its configured testing track. Configure the preview
host's Android association with the certificate Google Play uses to sign APKs
for that package. The explicit `web-wrapper` client remains available for a
rollback.

For a separate sideload test, the workflow supports `app=internal`, `release_channel=preview`,
`mode=sign`, `client=flutter-pilot` from reviewed `prod`. This builds a signed,
sideloadable APK in the regular preview signing environment. The separate
package `systems.suncoast.internal.preview.flutterpilot` uses the preview
hostname's Android association for the upload-key certificate. The APK is a
review artifact with no store upload step. Verify live Google sign-in, app details, and deployment history on a device.

Apple HTTPS sign-in requires a signed app, an Apple Associated Domains record,
and iOS 17.4 or macOS 14.4 or newer. Apple and Microsoft Store signing and
packaging for Flutter are later steps. Windows Google sign-in still needs a
supported gateway callback.
