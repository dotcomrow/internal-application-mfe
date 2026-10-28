import fs from "node:fs/promises";

function asString(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

const packageJson = JSON.parse(await fs.readFile("package.json", "utf8"));
const sourceManifest = JSON.parse(await fs.readFile("module.contract.json", "utf8"));
const moduleVersion = asString(
  process.env.MFE_MODULE_VERSION || process.env.MODULE_VERSION,
  asString(packageJson.version, "0.0.0"),
);
const buildId = asString(
  process.env.MFE_BUILD_VERSION || process.env.GITHUB_SHA,
  moduleVersion,
);

const builtManifest = {
  ...sourceManifest,
  identity: {
    ...sourceManifest.identity,
    version: moduleVersion,
    buildId,
  },
};

await fs.mkdir("dist", { recursive: true });
await fs.copyFile("module.definition.json", "dist/module.definition.json");
await fs.cp("schemas", "dist/schemas", { recursive: true });
await fs.writeFile(
  "dist/module.contract.json",
  `${JSON.stringify(builtManifest, null, 2)}\n`,
  "utf8",
);
