import { readFile } from "node:fs/promises";

const bundle = await readFile("dist/mfe-internal-operations.js", "utf8");
const manifest = JSON.parse(await readFile("dist/module.contract.json", "utf8"));

const forbiddenRuntimeMarkers = [
  "SuncoastMfeRegistry",
  "__SUNCOAST_AUTH__",
  "__SUNCOAST_RUNTIME__",
  "__SUNCOAST_BROWSER_NOTIFICATIONS__",
  "__SUNCOAST_MFE_BUILD_INFO__",
  "localStorage",
  "sessionStorage",
  "contract_http_fallback",
  "contract_graphql_fallback",
  "contract_storage_fallback",
  "migrationFallback",
  "serviceWorker.register",
  "pushManager.subscribe",
  "new EventSource",
  "new WebSocket",
  "tokenExchange",
];

for (const marker of forbiddenRuntimeMarkers) {
  if (bundle.includes(marker)) {
    throw new Error(`Contract-only bundle contains forbidden compatibility marker: ${marker}`);
  }
}

for (const legacyPresentationMarker of [
  "network-status-banner",
  "update-status-banner",
  "toast--visible",
  "toast--hiding",
]) {
  if (bundle.includes(legacyPresentationMarker)) {
    throw new Error(`Contract-only bundle contains legacy MFE-owned notification UI: ${legacyPresentationMarker}`);
  }
}

if (!bundle.includes("services.toasts")) {
  throw new Error("Contract-only bundle must present transient feedback through runtime.services.toasts.");
}

if (/\bfetch\s*\(/.test(bundle)) {
  throw new Error("Contract-only bundle must not issue direct fetch requests.");
}

if (manifest.metadata?.migrationMode !== "contract-only") {
  throw new Error("Built manifest is not contract-only.");
}

if (!manifest.$schema.includes("shell-contract-v0.8.0")) {
  throw new Error("Built manifest must reference the shell-contract v0.8.0 schema.");
}

for (const schemaFile of [
  "internal-operation-probe.request.schema.json",
  "internal-operation-probe.result.schema.json",
  "internal-operation-probe.progress.schema.json",
  "platform-app-operation.request.schema.json",
  "platform-app-operation.result.schema.json",
  "platform-notification-operation.request.schema.json",
  "platform-notification-operation.result.schema.json",
  "runtime-canary-operation.request.schema.json",
  "runtime-canary-operation.result.schema.json",
  "platform-operation.progress.schema.json",
]) {
  JSON.parse(await readFile(`dist/schemas/${schemaFile}`, "utf8"));
}

console.log("Validated contract-only bundle with no legacy runtime fallbacks.");
