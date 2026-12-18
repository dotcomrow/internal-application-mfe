import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const mainSource = await readFile(new URL("../src/ui/main.ts", import.meta.url), "utf8");
const moduleSource = await readFile(new URL("../src/operations-module.ts", import.meta.url), "utf8");
const styleSource = await readFile(new URL("../src/ui/styles.ts", import.meta.url), "utf8");

function sourceSection(source, start, end) {
  const startIndex = source.indexOf(start);
  assert.notEqual(startIndex, -1, `Missing source marker: ${start}`);
  const endIndex = source.indexOf(end, startIndex + start.length);
  assert.notEqual(endIndex, -1, `Missing source marker: ${end}`);
  return source.slice(startIndex, endIndex);
}

test("normal renders retain the mounted MFE shell", () => {
  const renderSource = sourceSection(mainSource, "function render(): void", "export function mountInternalOperationsMfe");
  assert.doesNotMatch(renderSource, /appRoot\.replaceChildren\s*\(/);
  assert.match(renderSource, /:scope > \.app-shell/);
  assert.match(renderSource, /if \(!shell\.isConnected\)/);
});

test("notification background renders retain the existing notification page", () => {
  const updateSource = sourceSection(
    mainSource,
    "function updateRenderedPageContent",
    "function render(): void",
  );
  assert.match(updateSource, /currentPage\.classList\.contains\("platform-notifications-page"\)/);
  assert.match(updateSource, /nextPage\.classList\.contains\("platform-notifications-page"\)/);
  assert.match(updateSource, /replaceDirectChildrenWithoutCollapse\(currentPage, nextPage, preservedChildren\)/);
  assert.match(updateSource, /return "notification";/);

  const renderSource = sourceSection(mainSource, "function render(): void", "export function mountInternalOperationsMfe");
  assert.match(renderSource, /pageUpdateKind = updateRenderedPageContent\(content, createContent\(\)\)/);
  assert.doesNotMatch(renderSource, /content\.replaceChildren\s*\(/);
  assert.match(renderSource, /!updatingPersistentPageInPlace[\s\S]*?appRoot\.contains\(activeElement\)/);
  assert.match(renderSource, /:is\(\.platform-notifications-page, \.system-status-page\)/);
  assert.doesNotMatch(renderSource, /isElementInsideMfeSurface\(activeElement\)/);
  assert.match(renderSource, /scheduleMfeMutationStateRestore\(scrollState, focusSnapshot\)/);
});

test("notification dropdowns remain mounted while data loads and selections change", () => {
  const targetPanelSource = sourceSection(
    mainSource,
    "function createPlatformNotificationTargetPanel",
    "function createPlatformNotificationTestPanel",
  );
  assert.match(targetPanelSource, /select\.disabled = apps\.length === 0/);
  assert.match(targetPanelSource, /option\.textContent = "No apps loaded"/);
  assert.match(targetPanelSource, /data\.notificationTargetStatus|dataset\.notificationTargetStatus/);

  const synchronizationSource = sourceSection(
    mainSource,
    "function syncNotificationTargetSelect",
    "function updateRenderedPageContent",
  );
  assert.match(synchronizationSource, /syncNotificationSelectOptions\(currentSelect, nextSelect\)/);
  assert.match(synchronizationSource, /getNotificationSelectOptionSignature/);
  assert.match(synchronizationSource, /currentSelect\.value = nextValue/);
  assert.match(synchronizationSource, /syncNotificationTargetPanel/);
  assert.match(synchronizationSource, /function syncNotificationTestPanel/);
  assert.match(synchronizationSource, /current: currentForm, next: nextForm/);

  const updateSource = sourceSection(
    mainSource,
    "function updateRenderedPageContent",
    "function render(): void",
  );
  assert.match(updateSource, /current: currentTargetPanel/);
  assert.match(updateSource, /next: nextTargetPanel/);
  assert.match(updateSource, /current: currentTestPanel/);
  assert.match(updateSource, /next: nextTestPanel/);
});

test("system status GraphQL completion is batched and stale responses are ignored", () => {
  const graphqlSource = sourceSection(
    mainSource,
    "async function fetchVmStatsViaGraphQL",
    "async function listVmStatsSystemsViaGraphQL",
  );
  assert.doesNotMatch(graphqlSource, /onPartialUpdate|publishPartialSnapshot/);
  assert.match(graphqlSource, /const settled = await Promise\.all/);
  assert.match(graphqlSource, /return withVmStatsLoadedSections/);

  const snapshotSource = sourceSection(
    mainSource,
    "async function loadSystemStatusSnapshot",
    "function normalizeRuntimeStatusSummary",
  );
  assert.match(snapshotSource, /const loadSequence = \+\+systemStatusSnapshotLoadSequence/);
  assert.match(snapshotSource, /getSystemStatusInitialSnapshotSections\(\)/);
  assert.match(snapshotSource, /loadSequence !== systemStatusSnapshotLoadSequence/);
  assert.match(snapshotSource, /systemStatusSelectedId !== systemId/);
  assert.equal((snapshotSource.match(/renderSystemStatusView\(\)/g) ?? []).length, 2);
  assert.doesNotMatch(snapshotSource, /applySnapshot|onPartialUpdate/);
});

test("system status same-view updates preserve unchanged render regions", () => {
  const pageSource = sourceSection(mainSource, "function createSystemStatusPage", "function createAuthGatewayPage");
  assert.match(pageSource, /dataset\.systemStatusMode = "list"/);
  assert.match(pageSource, /dataset\.systemStatusMode = "detail"/);
  assert.match(pageSource, /dataset\.systemStatusRegion = "hero"/);
  assert.match(pageSource, /dataset\.systemStatusRegion = "summary"/);
  assert.match(pageSource, /dataset\.systemStatusRegion = "detail"/);

  const updateSource = sourceSection(mainSource, "function syncSystemStatusPage", "function render(): void");
  assert.match(updateSource, /currentRegion\.outerHTML === nextRegion\.outerHTML/);
  assert.match(updateSource, /preservedChildren\.push/);
  assert.match(updateSource, /syncSystemStatusPage\(currentPage, nextPage\)/);
  assert.match(updateSource, /return "system-status"/);
});

test("Preferences leaves device management with the account profile", () => {
  const page = sourceSection(mainSource, "function createPreferencesPage", "\nfunction ");
  assert.match(page, /Manage your browser notification devices in your account profile/);
  assert.doesNotMatch(page, /Make favorite|Browser push devices|browseBrowserSubscriptions/);
  assert.doesNotMatch(mainSource, /setbrowsersubscriptionrouting|setpreferredbrowsersubscription/);

  const deployment = sourceSection(
    mainSource,
    "async function queuePlatformAppOperation",
    "const receipt = await submitPlatformContractOperation",
  );
  assert.match(deployment, /await readAccountNotificationDeviceTarget\(notificationContext\.user\.email\)/);
  assert.match(deployment, /browser_push_device_target = savedTarget/);
});

test("platform app reloads request data through the shell-owned WebSocket", () => {
  const graphqlSource = sourceSection(
    mainSource,
    "async function requestContractPlatformGraphql",
    "function unwrapPlatformGraphqlData",
  );
  assert.match(graphqlSource, /operationName:\s*"PlatformManagementAction"/);
  assert.match(graphqlSource, /transport:\s*"websocket"/);
  assert.doesNotMatch(graphqlSource, /transport:\s*"http"/);

  const loadSource = sourceSection(
    mainSource,
    "async function loadPlatformManagement",
    "function sortPlatformNotificationTemplates",
  );
  assert.match(loadSource, /Loading organization apps through the live WebSocket/);
});

test("active platform updates expose the supported cancel action", () => {
  assert.match(mainSource, /cancelOperation:\s*"gravitee_platform_deploy_api_canceloperation"/);
  const cancelSource = sourceSection(
    mainSource,
    "async function cancelPlatformAppOperation",
    "async function savePlatformDeploySecretsFromForm",
  );
  assert.match(cancelSource, /path:\s*\{ id: operation\.id \}/);
  assert.match(cancelSource, /await loadPlatformManagement\(true\)/);

  const confirmationSource = sourceSection(
    mainSource,
    "function createPlatformAppConfirmationDialog",
    "function createPlatformDeploySecretsDialog",
  );
  assert.match(confirmationSource, /Cancel active update/);
  assert.match(confirmationSource, /releases the deployment lock/);
});

test("realtime probe joins the shared GraphQL WebSocket instead of opening SSE", () => {
  const realtimeSource = sourceSection(
    mainSource,
    "async function startContractRealtimeProbe",
    "async function stopContractRealtimeProbe",
  );
  assert.match(realtimeSource, /target:\s*"platform-graphql"/);
  assert.match(realtimeSource, /transport:\s*"graphql-ws"/);
  assert.match(realtimeSource, /operationName:\s*"InternalRealtimeProbe"/);
  assert.doesNotMatch(realtimeSource, /transport:\s*"sse"/);
});

test("operation watch startup does not duplicate its initial realtime snapshot", () => {
  const bridgeSource = sourceSection(
    mainSource,
    "function installContractExperienceBridge",
    "function uninstallContractExperienceBridge",
  );
  assert.match(bridgeSource, /void startContractOperationsWatch\(\)/);
  assert.doesNotMatch(bridgeSource, /refreshContractOperationReceipts/);
  const watchSource = sourceSection(
    mainSource,
    "async function startContractOperationsWatch",
    "async function refreshContractOperationReceipts",
  );
  assert.match(watchSource, /limit: 25/);
});

test("desktop function dropdown remains mounted without pulling scroll to the top", () => {
  const navigationSource = sourceSection(
    mainSource,
    "let desktopFunctionSelectorDismissController",
    "function removeTouchNavigationPortal",
  );
  assert.match(navigationSource, /button\.dataset\.viewId = item\.id/);
  assert.match(navigationSource, /summary\.addEventListener\("mousedown", \(event\) => \{\s*event\.preventDefault\(\)/);
  assert.match(navigationSource, /document\.addEventListener\("pointerdown", closeWhenOutside/);
  assert.match(navigationSource, /document\.addEventListener\("focusin", closeWhenOutside/);
  assert.match(navigationSource, /wrapper\.contains\(target\)/);
  assert.match(navigationSource, /wrapper\.removeAttribute\("open"\)/);
  assert.match(navigationSource, /wrapper\.addEventListener\("toggle"/);
  assert.match(navigationSource, /!wrapper\.contains\(activeElement\)[\s\S]*?activeElement\.blur\(\)/);

  const synchronizationSource = sourceSection(
    mainSource,
    "function syncDesktopNavigationActiveState",
    "function createCountBadge",
  );
  assert.match(synchronizationSource, /activeLabel\.textContent = activeItem\.label/);
  assert.match(synchronizationSource, /button\.classList\.toggle\("function-selector__option--active", active\)/);
  assert.doesNotMatch(synchronizationSource, /removeAttribute\("open"\)/);

  const renderSource = sourceSection(mainSource, "function render(): void", "export function mountInternalOperationsMfe");
  assert.doesNotMatch(renderSource, /!activeElement\.closest\("\.function-nav--desktop"\)/);
  assert.match(renderSource, /appRoot\.contains\(activeElement\)[\s\S]*?activeElement\.blur\(\)/);
  assert.match(renderSource, /desktopNavigation = existingShell\?\.querySelector<HTMLElement>\([\s\S]*?\) \?\? createNav\("desktop"\)/);
  assert.match(renderSource, /syncDesktopNavigationActiveState\(desktopNavigation\)/);
  assert.match(renderSource, /topbar\.firstElementChild !== desktopNavigation/);
  assert.doesNotMatch(renderSource, /desktopNavigation = createNav\("desktop"\)/);
});

test("mobile content clears the shell controls and exactly the visible bottom navigator", () => {
  const contentSource = sourceSection(mainSource, "function createContent(): HTMLElement", "function createPublishToProdDialog");
  assert.match(contentSource, /content\.firstElementChild\.classList\.add\("mfe-top-right-safe-zone"\)/);
  assert.match(
    styleSource,
    /--app-mobile-top-chrome-clearance:\s*calc\(4\.25rem\s*\+\s*env\(safe-area-inset-top\)\);/,
  );
  assert.match(
    styleSource,
    /--app-mobile-top-controls-width:\s*calc\(7rem\s*\+\s*env\(safe-area-inset-right\)\);/,
  );
  assert.match(
    styleSource,
    /--app-page-bottom-clearance:\s*var\(--app-touch-nav-height\);/,
  );
  assert.doesNotMatch(
    styleSource,
    /--app-page-bottom-clearance:\s*calc\(var\(--app-touch-nav-height\)\s*\+/,
  );
  assert.match(
    styleSource,
    /\.function-nav--touch\s*\{[\s\S]*?border-top:\s*1px solid var\(--app-border\);/,
  );
  assert.match(
    styleSource,
    /\.app-shell\.app-shell--touch\s*\{[\s\S]*?padding-bottom:\s*var\(--app-page-bottom-clearance\);/,
  );
  assert.doesNotMatch(
    styleSource,
    /\.app-shell\.app-shell--touch\s*\{[^}]*padding-top:/,
  );
  assert.match(
    styleSource,
    /\.app-shell\.app-shell--touch \.mfe-top-right-safe-zone\s*\{[\s\S]*?min-height:\s*var\(--app-mobile-top-chrome-clearance\);[\s\S]*?padding-right:\s*var\(--app-mobile-top-controls-width\);/,
  );
  assert.match(
    styleSource,
    /\.app-shell--touch \.system-status-page--list \.system-status__hero\.mfe-top-right-safe-zone\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\) var\(--app-mobile-top-controls-width\);[\s\S]*?grid-template-rows:\s*minmax\(var\(--app-mobile-top-chrome-clearance\), auto\) auto;/,
  );
  assert.match(
    styleSource,
    /\.app-shell--touch \.system-status-page--list \.system-status__hero-status\s*\{[\s\S]*?grid-column:\s*1 \/ -1;[\s\S]*?grid-row:\s*2;/,
  );
  assert.match(
    styleSource,
    /\.app-shell--touch \.page-content\s*\{[\s\S]*?padding-bottom:\s*var\(--app-page-bottom-clearance\);[\s\S]*?scroll-padding-bottom:\s*var\(--app-page-bottom-clearance\);/,
  );
});

test("preference hydration blocks the app and retries until the account snapshot loads", () => {
  const hydrationSource = sourceSection(
    mainSource,
    "async function hydrateContractStorage",
    "async function invalidateContractAdministrativeCaches",
  );

  assert.match(hydrationSource, /setPreferenceLoadingGate\(0\)/);
  assert.match(hydrationSource, /loadPreferencesUntilAvailable\(/);
  assert.match(hydrationSource, /PREFERENCE_RETRY_INITIAL_DELAY_MS/);
  assert.match(hydrationSource, /PREFERENCE_RETRY_MAX_DELAY_MS/);
  assert.match(hydrationSource, /preferenceLoad\?\.status === "cancelled"/);
  assert.match(hydrationSource, /render\(\);\s*clearPreferenceLoadingGate\(\);/);
  assert.doesNotMatch(hydrationSource, /Preferences could not be loaded, so the app is using defaults/);
  assert.match(
    styleSource,
    /\.preferences-loading-gate\s*\{[\s\S]*?position:\s*fixed;[\s\S]*?z-index:\s*2147483100;/,
  );
});

test("preferences save automatically and refresh their rendered summary", () => {
  const saveSource = sourceSection(
    mainSource,
    "async function saveUserPreferencesFromForm",
    "async function resetUserPreferences",
  );
  assert.match(saveSource, /options:\s*\{ automatic\?: boolean \}/);
  assert.match(saveSource, /Preferences saved automatically\./);
  assert.match(saveSource, /await persistUserPreferences\(\);[\s\S]*?render\(\);/);

  const pageSource = sourceSection(
    mainSource,
    "function createPreferencesPage",
    "function createOverviewPage",
  );
  assert.match(pageSource, /Changes save automatically\./);
  assert.match(
    pageSource,
    /form\.addEventListener\("change",[\s\S]*?event\.target instanceof HTMLSelectElement[\s\S]*?saveUserPreferencesFromForm\(form, \{ automatic: true \}\)/,
  );
});

test("contract updates do not unmount or clear the MFE", () => {
  const updateSource = sourceSection(moduleSource, "    async update(input)", "    unmount() {");
  assert.doesNotMatch(updateSource, /unmountInternal\s*\(/);
  assert.doesNotMatch(updateSource, /innerHTML|replaceChildren/);
  assert.match(updateSource, /mounted\.update\(getRegistryProps\(\)\)/);

  const renderUpdateSource = sourceSection(
    mainSource,
    "function haveEquivalentModuleProps",
    "    unmount() {",
  );
  assert.match(renderUpdateSource, /haveEquivalentModuleProps\(activeMountRawProps, nextRawProps\)/);
  assert.match(renderUpdateSource, /return;/);
});

test("scroll preservation remains MFE-local and suppresses browser anchoring", () => {
  const activeElementSource = sourceSection(
    mainSource,
    "function getMfeActiveElement",
    "function captureMfeManagementScrollState",
  );
  assert.match(activeElementSource, /root instanceof ShadowRoot \? root\.activeElement/);
  assert.doesNotMatch(mainSource, /window\.scrollTo\s*\(/);
  assert.doesNotMatch(mainSource, /captureNotificationScrollAnchor|notificationAnchor:/);
  assert.match(styleSource, /\.page-content\s*\{[\s\S]*?overflow-anchor:\s*none;/);
  assert.match(styleSource, /\.page-content\s*\{[\s\S]*?scroll-behavior:\s*auto;/);
  const pageRootStyle = styleSource.match(/\.page-content > \[data-mfe-page-root\]\s*\{([^}]*)\}/);
  assert.ok(pageRootStyle, "Missing shared MFE page-root styles");
  assert.match(pageRootStyle[1], /overflow-anchor:\s*none;/);
  assert.doesNotMatch(pageRootStyle[1], /overflow(?:-x|-y)?\s*:/);
  assert.doesNotMatch(
    styleSource,
    /\.(?:platform-notifications-page|platform-notification-templates-page|preferences-page)\s*\{[^}]*overflow-x:\s*hidden;/,
  );
  assert.doesNotMatch(mainSource, /scrollIntoView\s*\(/);
  assert.doesNotMatch(mainSource, /(?:window|document|document\.documentElement|document\.body)\.scrollTo\s*\(/);

  const contentSource = sourceSection(mainSource, "function createContent(): HTMLElement", "function createPublishToProdDialog");
  const viewIds = [
    "overview",
    "system-status",
    "runtime-status",
    "billing",
    "auth-gateways",
    "mfe-management",
    "organization",
    "deployments",
    "notifications",
    "templates",
    "sync-lab",
    "operations-lab",
    "realtime-lab",
    "preferences",
  ];
  for (const viewId of viewIds) {
    assert.match(contentSource, new RegExp(`case "${viewId}":`));
  }
  assert.match(contentSource, /content\.dataset\.mfePageRoot = state\.activeView/);
  assert.equal((contentSource.match(/content = create[A-Za-z]+Page\(\)/g) ?? []).length, viewIds.length + 1);

  const captureSource = sourceSection(
    mainSource,
    "function captureMfeManagementScrollState",
    "function isElementInsideMfeSurface",
  );
  assert.match(captureSource, /\.page-content > \[data-mfe-page-root\]/);
  assert.match(captureSource, /activePageScrollTop:\s*activePage\?\.scrollTop \?\? 0/);
  assert.match(captureSource, /activePageScrollLeft:\s*activePage\?\.scrollLeft \?\? 0/);

  const restoreSource = sourceSection(
    mainSource,
    "function restoreMfeManagementScrollState",
    "function restoreMfeMutationState",
  );
  assert.match(restoreSource, /\.page-content > \[data-mfe-page-root\]/);
  assert.match(restoreSource, /activePage\.scrollTop = Math\.max\(0, Math\.floor\(state\.activePageScrollTop\)\)/);
  assert.match(restoreSource, /activePage\.scrollLeft = Math\.max\(0, Math\.floor\(state\.activePageScrollLeft\)\)/);
});

test("deferred restoration is limited to focused controls and cancelled by user scrolling", () => {
  const interactionSource = sourceSection(
    mainSource,
    "const INTERACTION_SCROLL_RESTORE_WINDOW_MS",
    "function restoreMfeManagementScrollState",
  );
  assert.match(interactionSource, /INTERACTION_SCROLL_RESTORE_WINDOW_MS = 1_000/);
  assert.match(interactionSource, /function getRenderScrollState[\s\S]*?cancelPendingInteractionScrollState\(\);/);
  assert.match(interactionSource, /function cancelPendingInteractionScrollOnUserScroll[\s\S]*?cancelScheduledRenderScrollRestore\(\);/);

  const renderSource = sourceSection(mainSource, "function render(): void", "export function mountInternalOperationsMfe");
  assert.doesNotMatch(renderSource, /window\.setTimeout/);
  const mutationRestoreSource = sourceSection(
    mainSource,
    "function scheduleMfeMutationStateRestore",
    "function syncElementAttributes",
  );
  assert.equal((mutationRestoreSource.match(/window\.requestAnimationFrame/g) ?? []).length, 2);
  assert.match(mutationRestoreSource, /restoreIfCurrent\(\);[\s\S]*?if \(!focusSnapshot\) \{\s*return;/);
  assert.match(mutationRestoreSource, /restoreGeneration !== renderScrollRestoreGeneration/);
  assert.match(mainSource, /focus\(\{ preventScroll: true \}\)/);
});

test("every programmatically-created button has an explicit type", () => {
  const sourceFile = ts.createSourceFile(
    "src/ui/main.ts",
    mainSource,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const missingTypes = [];

  function visit(node) {
    if (
      ts.isCallExpression(node)
      && ts.isIdentifier(node.expression)
      && node.expression.text === "createElement"
      && node.arguments[0]
      && ts.isStringLiteral(node.arguments[0])
      && node.arguments[0].text === "button"
    ) {
      const initializer = node.arguments[1];
      const parameter = initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))
        ? initializer.parameters[0]?.name
        : null;
      const parameterName = parameter && ts.isIdentifier(parameter) ? parameter.text : null;
      let hasExplicitType = false;
      if (initializer && parameterName) {
        function findTypeAssignment(child) {
          if (
            ts.isBinaryExpression(child)
            && child.operatorToken.kind === ts.SyntaxKind.EqualsToken
            && ts.isPropertyAccessExpression(child.left)
            && ts.isIdentifier(child.left.expression)
            && child.left.expression.text === parameterName
            && child.left.name.text === "type"
          ) {
            hasExplicitType = true;
          }
          ts.forEachChild(child, findTypeAssignment);
        }
        findTypeAssignment(initializer.body);
      }
      if (!hasExplicitType) {
        const position = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
        missingTypes.push(position.line + 1);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  assert.deepEqual(missingTypes, [], `Buttons without an explicit type at lines: ${missingTypes.join(", ")}`);
});
