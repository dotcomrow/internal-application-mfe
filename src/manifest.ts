import { assertValidModuleManifest } from "@dotcomrow/shell-contract";
import type { ModuleManifestV1 } from "@dotcomrow/shell-contract";
import moduleContractJson from "../module.contract.json";
import moduleDefinitionJson from "../module.definition.json";

export const moduleDefinition = moduleDefinitionJson;

const contractManifestCandidate: unknown = moduleContractJson;
assertValidModuleManifest(contractManifestCandidate);
export const contractModuleManifest: ModuleManifestV1 = contractManifestCandidate;
