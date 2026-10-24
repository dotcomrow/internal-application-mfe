import { readFile } from "node:fs/promises";
import { assertValidModuleManifest } from "@dotcomrow/shell-contract";

const contractManifest = JSON.parse(await readFile("module.contract.json", "utf8"));
const legacyDefinition = JSON.parse(await readFile("module.definition.json", "utf8"));
const moduleSeed = JSON.parse(await readFile("directus/cms-module.seed.json", "utf8"));

assertValidModuleManifest(contractManifest);

if (contractManifest.identity.moduleKey !== legacyDefinition.module_key) {
  throw new Error(
    `Contract module key ${contractManifest.identity.moduleKey} does not match legacy module key ${legacyDefinition.module_key}.`,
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

if (contractManifest.io.propsSchema.uri !== "./module.definition.json#/io/props_schema") {
  throw new Error("Contract props schema must reference the compatibility definition's props schema.");
}

const requiredCapabilities = new Set(
  contractManifest.capabilities
    .filter((capability) => capability.level === "required")
    .map((capability) => capability.name),
);
for (const capability of ["auth", "http", "graphql", "storage"]) {
  if (!requiredCapabilities.has(capability)) {
    throw new Error(`Contract manifest must require the ${capability} capability.`);
  }
}

console.log(
  `Validated ${contractManifest.identity.moduleKey} against ${contractManifest.contract.name} ${contractManifest.contract.supported.minimum}.`,
);
