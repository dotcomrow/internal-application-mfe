import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

export function readEnvironment(mode = "production") {
  const cwd = process.cwd();
  const files = [
    `.env.${mode}.local`,
    `.env.${mode}`,
    ".env.local",
    ".env",
  ];

  const loaded = {};
  for (const name of files) {
    const fullPath = path.join(cwd, name);
    if (!fs.existsSync(fullPath)) {
      continue;
    }
    const parsed = dotenv.parse(fs.readFileSync(fullPath));
    Object.assign(loaded, parsed);
  }

  return {
    MFE_PREVIEW_AUTH_GATEWAY_URL:
      process.env.MFE_PREVIEW_AUTH_GATEWAY_URL ??
      loaded.MFE_PREVIEW_AUTH_GATEWAY_URL ??
      process.env.MFE_PREVIEW_AUTH_ISSUER_URL ??
      loaded.MFE_PREVIEW_AUTH_ISSUER_URL ??
      "https://login.suncoast.systems",
    MFE_PREVIEW_AUTH_APP_SLUG:
      process.env.MFE_PREVIEW_AUTH_APP_SLUG ??
      loaded.MFE_PREVIEW_AUTH_APP_SLUG ??
      "example-mfe-dev",
    MFE_PREVIEW_AUTH_CODE_PARAM:
      process.env.MFE_PREVIEW_AUTH_CODE_PARAM ?? loaded.MFE_PREVIEW_AUTH_CODE_PARAM ?? "gateway_code",
    MFE_PREVIEW_PORT: process.env.MFE_PREVIEW_PORT ?? loaded.MFE_PREVIEW_PORT ?? "4173",
    MFE_PREVIEW_VM_STATS_BASE_URL:
      process.env.MFE_PREVIEW_VM_STATS_BASE_URL ?? loaded.MFE_PREVIEW_VM_STATS_BASE_URL ?? "",
    MFE_PREVIEW_VM_STATS_SYSTEMS_PATH:
      process.env.MFE_PREVIEW_VM_STATS_SYSTEMS_PATH ?? loaded.MFE_PREVIEW_VM_STATS_SYSTEMS_PATH ?? "",
    MFE_PREVIEW_VM_STATS_SNAPSHOT_PATH:
      process.env.MFE_PREVIEW_VM_STATS_SNAPSHOT_PATH ?? loaded.MFE_PREVIEW_VM_STATS_SNAPSHOT_PATH ?? "",
    MFE_PREVIEW_CLOUD_BILLING_GRAPHQL_ENDPOINT:
      process.env.MFE_PREVIEW_CLOUD_BILLING_GRAPHQL_ENDPOINT ?? loaded.MFE_PREVIEW_CLOUD_BILLING_GRAPHQL_ENDPOINT ?? "",
    MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_NAME:
      process.env.MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_NAME ?? loaded.MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_NAME ?? "",
    MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_CANDIDATES:
      process.env.MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_CANDIDATES ?? loaded.MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_CANDIDATES ?? "",
    MFE_PREVIEW_CLOUD_BILLING_SERVICES:
      process.env.MFE_PREVIEW_CLOUD_BILLING_SERVICES ?? loaded.MFE_PREVIEW_CLOUD_BILLING_SERVICES ?? "",
  };
}

export function asEsbuildDefines(env, buildMeta = {}) {
  const moduleVersion =
    typeof buildMeta.moduleVersion === "string" ? buildMeta.moduleVersion.trim() : "";
  const buildVersion =
    typeof buildMeta.version === "string" ? buildMeta.version.trim() : "";
  const buildCommit =
    typeof buildMeta.commit === "string" ? buildMeta.commit.trim() : "";
  const buildTimestamp =
    typeof buildMeta.timestamp === "string" ? buildMeta.timestamp.trim() : "";
  const buildMode = typeof buildMeta.mode === "string" ? buildMeta.mode.trim() : "";

  return {
    __MFE_PREVIEW_AUTH_GATEWAY_URL__: JSON.stringify(env.MFE_PREVIEW_AUTH_GATEWAY_URL),
    __MFE_PREVIEW_AUTH_APP_SLUG__: JSON.stringify(env.MFE_PREVIEW_AUTH_APP_SLUG),
    __MFE_PREVIEW_AUTH_CODE_PARAM__: JSON.stringify(env.MFE_PREVIEW_AUTH_CODE_PARAM),
    __MFE_PREVIEW_VM_STATS_BASE_URL__: JSON.stringify(env.MFE_PREVIEW_VM_STATS_BASE_URL),
    __MFE_PREVIEW_VM_STATS_SYSTEMS_PATH__: JSON.stringify(env.MFE_PREVIEW_VM_STATS_SYSTEMS_PATH),
    __MFE_PREVIEW_VM_STATS_SNAPSHOT_PATH__: JSON.stringify(env.MFE_PREVIEW_VM_STATS_SNAPSHOT_PATH),
    __MFE_PREVIEW_CLOUD_BILLING_GRAPHQL_ENDPOINT__: JSON.stringify(env.MFE_PREVIEW_CLOUD_BILLING_GRAPHQL_ENDPOINT),
    __MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_NAME__: JSON.stringify(env.MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_NAME),
    __MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_CANDIDATES__: JSON.stringify(env.MFE_PREVIEW_CLOUD_BILLING_HASURA_ACTION_CANDIDATES),
    __MFE_PREVIEW_CLOUD_BILLING_SERVICES__: JSON.stringify(env.MFE_PREVIEW_CLOUD_BILLING_SERVICES),
    __MFE_MODULE_VERSION__: JSON.stringify(moduleVersion),
    __MFE_BUILD_VERSION__: JSON.stringify(buildVersion),
    __MFE_BUILD_COMMIT__: JSON.stringify(buildCommit),
    __MFE_BUILD_TIMESTAMP__: JSON.stringify(buildTimestamp),
    __MFE_BUILD_MODE__: JSON.stringify(buildMode),
  };
}
