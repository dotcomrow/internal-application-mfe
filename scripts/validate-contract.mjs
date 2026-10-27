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
  await readFile("preview/main.ts", "utf8"),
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

if (contractManifest.contract.supported.minimum !== "1.2.0") {
  throw new Error("Contract-native caching requires shell contract 1.2.0 or newer.");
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
if (realtimeProbe.target !== "shell"
  || realtimeProbe.transport !== "sse"
  || realtimeProbe.endpointPath !== "/api/realtime/events"
  || realtimeProbe.channels.length !== 1
  || realtimeProbe.channels[0] !== "internal.realtime.probe") {
  throw new Error("Realtime probe must be restricted to the shell SSE probe channel.");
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
  "realtime",
  "notifications",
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
