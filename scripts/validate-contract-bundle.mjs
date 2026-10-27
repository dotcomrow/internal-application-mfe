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

if (/\bfetch\s*\(/.test(bundle)) {
  throw new Error("Contract-only bundle must not issue direct fetch requests.");
}

if (manifest.metadata?.migrationMode !== "contract-only") {
  throw new Error("Built manifest is not contract-only.");
}

console.log("Validated contract-only bundle with no legacy runtime fallbacks.");
