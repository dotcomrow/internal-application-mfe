import { readFile } from "node:fs/promises";
import { assertValidModuleManifest } from "@dotcomrow/shell-contract";

const contractManifest = JSON.parse(await readFile("module.contract.json", "utf8"));
const propsDefinition = JSON.parse(await readFile("module.definition.json", "utf8"));
const moduleSeed = JSON.parse(await readFile("directus/cms-module.seed.json", "utf8"));
const entrySource = await readFile("src/index.ts", "utf8");
const runtimeSource = [
  entrySource,
  await readFile("src/contract-adapter.ts", "utf8"),
  await readFile("src/operations-module.ts", "utf8"),
  await readFile("src/ui/main.ts", "utf8"),
].join("\n");

assertValidModuleManifest(contractManifest);

if (contractManifest.identity.moduleKey !== propsDefinition.module_key) {
  throw new Error(
    `Contract module key ${contractManifest.identity.moduleKey} does not match props definition module key ${propsDefinition.module_key}.`,
  );
}

if (contractManifest.identity.moduleKey !== moduleSeed.module_key) {
  throw new Error(
    `Contract module key ${contractManifest.identity.moduleKey} does not match Directus seed module key ${moduleSeed.module_key}.`,
  );
}

if (contractManifest.execution.exportName !== "contractModuleDefinition") {
  throw new Error("Contract execution exportName must be contractModuleDefinition.");
}

if (contractManifest.execution.entry !== "./mfe-internal-operations.js") {
  throw new Error("Contract execution entry must resolve beside the published manifest.");
}

if (contractManifest.contract.supported.minimum !== "1.7.0") {
  throw new Error("Shared account preferences require shell contract protocol 1.7.0 or newer.");
}
if (!contractManifest.$schema.includes("shell-contract-v0.9.0")) {
  throw new Error("Contract manifest must reference the shell-contract v0.9.0 schema.");
}
if (propsDefinition.contract_version !== "1.7.0"
  || propsDefinition.compatibility?.min_host_contract_version !== "1.7.0") {
  throw new Error("Compatibility definition must require shell contract protocol 1.7.0.");
}

const syncCapability = contractManifest.capabilities.find((capability) => capability.name === "sync");
const syncOperationTypes = new Set(
  (syncCapability?.configuration?.operations ?? []).map((operation) => operation.type),
);
for (const operationType of [
  "internal.sync.probe.read",
  "internal.sync.probe.idempotent-write",
  "internal.sync.probe.destructive",
]) {
  if (!syncOperationTypes.has(operationType)) {
    throw new Error(`Sync capability must declare ${operationType}.`);
  }
}
for (const operation of syncCapability?.configuration?.operations ?? []) {
  if (operation.executionKinds.length !== 1
    || operation.executionKinds[0] !== "http"
    || operation.targets.length !== 1
    || operation.targets[0] !== "shell"
    || operation.httpPaths.length !== 1
    || operation.httpPaths[0] !== "/api/sync/probe"
    || operation.httpMethods.length !== 1
    || !["GET", "POST"].includes(operation.httpMethods[0])) {
    throw new Error(`Sync probe ${operation.type} must be restricted to the shell HTTP target.`);
  }
}

const realtimeCapability = contractManifest.capabilities.find((capability) => capability.name === "realtime");
const realtimeSubscriptions = realtimeCapability?.configuration?.subscriptions ?? [];
if (realtimeSubscriptions.length !== 1) {
  throw new Error("Realtime capability must declare exactly one probe subscription.");
}
const realtimeProbe = realtimeSubscriptions[0];
if (realtimeProbe.target !== "platform-graphql"
  || realtimeProbe.transport !== "graphql-ws"
  || realtimeProbe.endpointPath !== "/graphql"
  || realtimeProbe.channels.length !== 1
  || realtimeProbe.channels[0] !== "InternalRealtimeProbe") {
  throw new Error("Realtime probe must be restricted to the shared platform GraphQL WebSocket.");
}

const operationsCapability = contractManifest.capabilities.find((capability) => capability.name === "operations");
const operationsConfiguration = operationsCapability?.configuration ?? {};
if (operationsConfiguration.target !== "platform-graphql"
  || operationsConfiguration.realtimeTarget !== "platform-graphql"
  || operationsConfiguration.submitOperationName !== "SubmitPlatformOperation"
  || operationsConfiguration.getOperationName !== "GetPlatformOperation"
  || operationsConfiguration.listOperationName !== "ListPlatformOperations"
  || operationsConfiguration.cancelOperationName !== "CancelPlatformOperation"
  || operationsConfiguration.retryOperationName !== "RetryPlatformOperation"
  || operationsConfiguration.streamOperationName !== "StreamPlatformOperation"
  || operationsConfiguration.watchOperationsName !== "WatchPlatformOperations"
  || operationsConfiguration.maxWatchItems !== 100) {
  throw new Error("Operations capability must use the named platform GraphQL contract operations.");
}
const durableOperations = operationsConfiguration.operations ?? [];
const durableOperationRoutes = new Map(durableOperations.map((operation) => [operation.type, operation]));
const operationSchemaUris = {
  requestSchema: "./manifest.json#/definition/io/operation_schemas/request",
  resultSchema: "./manifest.json#/definition/io/operation_schemas/result",
  progressSchema: "./manifest.json#/definition/io/operation_schemas/progress",
};
for (const [type, operationName] of [
  ["internal.operation.probe.echo", "echo"],
  ["internal.operation.probe.delay", "delay"],
  ["internal.operation.probe.failure", "fail"],
]) {
  const operation = durableOperationRoutes.get(type);
  if (!operation
    || operation.handler !== "platform-test-worker"
    || operation.operation !== operationName
    || operation.idempotencyRequired !== true
    || operation.offlineEligible !== false
    || operation.requiresForeground !== false
    || operation.requiresConfirmation !== false) {
    throw new Error(`Durable operation ${type} must use the bounded platform test worker route.`);
  }
  for (const [schemaKey, expectedUri] of Object.entries(operationSchemaUris)) {
    if (operation[schemaKey]?.uri !== expectedUri) {
      throw new Error(`Durable operation ${type} must reference its self-contained published ${schemaKey}.`);
    }
  }
}
for (const [type, operationName, safety, requiresConfirmation, requestSchemaKey, resultSchemaKey, retention = 604800] of [
  ["internal.platform.app-android-release", "platform.app.android-release", "idempotent-write", false, "android_store_request", "android_store_result"],
  ["internal.platform.app-deployment.queue", "platform.app.deploy", "idempotent-write", false, "platform_app_request", "platform_app_result"],
  ["internal.platform.app-destroy.queue", "platform.app.destroy", "destructive", true, "platform_app_request", "platform_app_result"],
  ["internal.platform.notification.queue", "platform.notification.queue", "idempotent-write", false, "platform_notification_request", "platform_notification_result"],
  ["internal.platform.registry.inventory.read", "platform.registry.inventory.read", "read", false, "keycloak_app_accounts_request", "keycloak_app_accounts_result", 900],
  ["internal.platform.runtime-canary.run", "platform.runtime-canary.run", "idempotent-write", false, "runtime_canary_request", "runtime_canary_result"],
]) {
  const operation = durableOperationRoutes.get(type);
  if (!operation
    || operation.handler !== "platform-operation-worker"
    || operation.operation !== operationName
    || operation.safety !== safety
    || operation.idempotencyRequired !== true
    || operation.offlineEligible !== false
    || operation.requiresConfirmation !== requiresConfirmation
    || operation.resultRetentionSeconds !== retention
    || operation.resourceKinds?.length !== 1) {
    throw new Error(`Durable platform operation ${type} must use the resource-bound platform operation worker route.`);
  }
  if (operation.requestSchema?.uri !== `./manifest.json#/definition/io/operation_schemas/${requestSchemaKey}`
    || operation.resultSchema?.uri !== `./manifest.json#/definition/io/operation_schemas/${resultSchemaKey}`
    || operation.progressSchema?.uri !== "./manifest.json#/definition/io/operation_schemas/platform_progress") {
    throw new Error(`Durable platform operation ${type} must reference its route-specific published schemas.`);
  }
}
for (const [schemaFile, schemaKey] of [
  ["platform-app-operation.request.schema.json", "platform_app_request"],
  ["platform-app-operation.result.schema.json", "platform_app_result"],
  ["platform-notification-operation.request.schema.json", "platform_notification_request"],
  ["platform-notification-operation.result.schema.json", "platform_notification_result"],
  ["runtime-canary-operation.request.schema.json", "runtime_canary_request"],
  ["runtime-canary-operation.result.schema.json", "runtime_canary_result"],
  ["keycloak-app-accounts.request.schema.json", "keycloak_app_accounts_request"],
  ["keycloak-app-accounts.result.schema.json", "keycloak_app_accounts_result"],
  ["platform-operation.progress.schema.json", "platform_progress"],
]) {
  const packagedSchema = JSON.parse(await readFile(`schemas/${schemaFile}`, "utf8"));
  if (JSON.stringify(packagedSchema) !== JSON.stringify(propsDefinition.io?.operation_schemas?.[schemaKey])) {
    throw new Error(`Published inline ${schemaKey} operation schema must match schemas/${schemaFile}.`);
  }
}
for (const [schemaName, schemaFile] of Object.entries({
  request: "schemas/internal-operation-probe.request.schema.json",
  result: "schemas/internal-operation-probe.result.schema.json",
  progress: "schemas/internal-operation-probe.progress.schema.json",
})) {
  const packagedSchema = JSON.parse(await readFile(schemaFile, "utf8"));
  if (JSON.stringify(packagedSchema) !== JSON.stringify(propsDefinition.io?.operation_schemas?.[schemaName])) {
    throw new Error(`Published inline ${schemaName} operation schema must match ${schemaFile}.`);
  }
}

if (contractManifest.io.propsSchema.uri !== "./module.definition.json#/io/props_schema") {
  throw new Error("Contract props schema must reference the compatibility definition's props schema.");
}

if (contractManifest.metadata?.migrationMode !== "contract-only") {
  throw new Error("Contract manifest metadata.migrationMode must be contract-only.");
}

const serializedManifest = JSON.stringify(contractManifest);
for (const forbiddenKey of [
  "legacyGlobalFallback",
  "legacyDirectFetchFallback",
  "legacyLocalStorageFallback",
  "legacyGlobalsRequired",
  "legacyDefinition",
]) {
  if (serializedManifest.includes(`\"${forbiddenKey}\"`)) {
    throw new Error(`Contract-only manifest must not contain ${forbiddenKey}.`);
  }
}

if (entrySource.includes("SuncoastMfeRegistry") || entrySource.includes("__SUNCOAST_MFE_BUILD_INFO__")) {
  throw new Error("Contract-only entrypoint must not register legacy shell globals.");
}

for (const forbiddenMarker of [
  "__SUNCOAST_AUTH__",
  "__SUNCOAST_RUNTIME__",
  "__SUNCOAST_BROWSER_NOTIFICATIONS__",
  "localStorage",
  "sessionStorage",
  "serviceWorker.register",
  "pushManager.subscribe",
  "new EventSource",
  "new WebSocket",
  "migrationFallback",
  "tokenExchange",
]) {
  if (runtimeSource.includes(forbiddenMarker)) {
    throw new Error(`Contract-only runtime source contains forbidden marker: ${forbiddenMarker}`);
  }
}

if (/\bfetch\s*\(/.test(runtimeSource)) {
  throw new Error("Contract-only runtime source must not issue direct fetch requests.");
}
if (!runtimeSource.includes("runtime.services.operations")) {
  throw new Error("Contract runtime must consume durable operations through runtime.services.operations.");
}
if (!runtimeSource.includes("runtime.services.toasts")) {
  throw new Error("Contract runtime must present transient feedback through runtime.services.toasts.");
}

const requiredCapabilities = new Set(
  contractManifest.capabilities
    .filter((capability) => capability.level === "required")
    .map((capability) => capability.name),
);
for (const capability of [
  "auth",
  "http",
  "graphql",
  "storage",
  "cache",
  "device",
  "events",
  "navigation",
  "network",
  "sync",
  "operations",
  "realtime",
  "notifications",
  "toasts",
  "telemetry",
  "updates",
]) {
  if (!requiredCapabilities.has(capability)) {
    throw new Error(`Contract manifest must require the ${capability} capability.`);
  }
}

console.log(
  `Validated ${contractManifest.identity.moduleKey} against ${contractManifest.contract.name} ${contractManifest.contract.supported.minimum}.`,
);
