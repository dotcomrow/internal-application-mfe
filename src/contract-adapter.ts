import {
  contractFailure,
  contractSuccess,
} from "@dotcomrow/shell-contract";
import type {
  ContractResult,
  JsonObject,
  JsonValue,
  ModuleCommand,
  ModuleDefinitionV1,
  ModuleInstance,
  ModuleManifestV1,
  ShellRuntimeV1,
} from "@dotcomrow/shell-contract";
import { buildEnvDefaults } from "./build-env";
import { MODULE_KEY, MODULE_VERSION } from "./constants";
import type { ModuleAsyncConfig, ModuleContext, ModuleRuntime } from "./contracts";
import { contractModuleManifest } from "./manifest";
import { createModule, normalizeAsyncConfig, resolveChatProps } from "./operations-module";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function eventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${MODULE_KEY}:${Date.now()}:${Math.random().toString(16).slice(2)}`;
}

function resolvedManifest(): ModuleManifestV1 {
  return {
    ...contractModuleManifest,
    identity: {
      ...contractModuleManifest.identity,
      version: buildEnvDefaults.moduleVersion || MODULE_VERSION,
      buildId:
        buildEnvDefaults.buildVersion
        || buildEnvDefaults.buildCommit
        || MODULE_VERSION,
    },
  };
}

function reportEventFailure(runtime: ShellRuntimeV1, eventType: string, result: ContractResult<void>): void {
  if (result.ok) return;
  runtime.services.telemetry.error(result.error, {
    moduleKey: MODULE_KEY,
    eventType,
  });
}

function createInternalRuntime(
  runtime: ShellRuntimeV1,
  props: JsonObject,
  element: HTMLElement,
): ModuleRuntime {
  const normalizedProps = resolveChatProps(props, normalizeAsyncConfig(props.async));
  const context: ModuleContext = {
    moduleKey: runtime.module.moduleKey || MODULE_KEY,
    instanceId: runtime.module.instanceId,
    hostElement: element,
    props: {
      ...asRecord(props),
      ...normalizedProps,
      async: normalizedProps.async,
    },
    async: normalizedProps.async as ModuleAsyncConfig,
    signal: runtime.signal,
    contractRuntime: runtime,
    environment: {
      cacheKey: [
        runtime.app.appId,
        runtime.app.siteKey,
        runtime.app.releaseChannel,
        runtime.app.slug,
        runtime.module.moduleKey,
        runtime.module.instanceId,
      ].join(":"),
      source: "@dotcomrow/shell-contract:v1",
    },
    emit: (event) => {
      void runtime.services.events.publish({
        id: eventId(),
        type: event.type,
        version: "1.0.0",
        source: event.sourceModuleKey || MODULE_KEY,
        timestamp: event.timestamp,
        payload: event.payload,
      }).then((result) => reportEventFailure(runtime, event.type, result));
    },
  };
  return createModule(context);
}

function commandFailure(message: string): ContractResult<JsonValue | void> {
  return contractFailure({
    code: "INVALID_INPUT",
    message,
    retryable: false,
  });
}

export function createContractModuleDefinition(): ModuleDefinitionV1 {
  return {
    manifest: resolvedManifest(),
    create({ runtime, props }): ModuleInstance {
      let currentProps = props;
      let moduleRuntime: ModuleRuntime | null = null;
      let abortListener: (() => void) | null = null;

      const unmount = async () => {
        if (abortListener) {
          runtime.signal.removeEventListener("abort", abortListener);
          abortListener = null;
        }
        if (moduleRuntime) {
          await moduleRuntime.unmount();
          moduleRuntime = null;
        }
      };

      return {
        async mount({ element }) {
          await unmount();
          moduleRuntime = createInternalRuntime(runtime, currentProps, element);
          await moduleRuntime.init?.({ props: asRecord(currentProps) });
          await moduleRuntime.mount({ element });
          abortListener = () => void unmount();
          runtime.signal.addEventListener("abort", abortListener, { once: true });
        },
        async update(nextProps) {
          currentProps = nextProps;
          await moduleRuntime?.update?.({ props: asRecord(nextProps) });
        },
        async handleCommand(command: ModuleCommand) {
          if (!moduleRuntime?.handleCommand) {
            return commandFailure(`Unsupported command: ${command.name}`);
          }
          const result = await moduleRuntime.handleCommand({
            name: command.name,
            payload: command.payload,
          });
          if (!result) return contractSuccess(undefined);
          if (!result.ok) return commandFailure(result.error || `Command failed: ${command.name}`);
          return contractSuccess(result.data);
        },
        async suspend(reason) {
          await moduleRuntime?.suspend?.(reason);
        },
        async resume() {
          await moduleRuntime?.resume?.();
        },
        health() {
          const authCapability = runtime.capabilities.find((capability) => capability.name === "auth");
          const httpCapability = runtime.capabilities.find((capability) => capability.name === "http");
          const graphqlCapability = runtime.capabilities.find((capability) => capability.name === "graphql");
          const notificationsCapability = runtime.capabilities.find((capability) => capability.name === "notifications");
          const toastsCapability = runtime.capabilities.find((capability) => capability.name === "toasts");
          const deviceCapability = runtime.capabilities.find((capability) => capability.name === "device");
          const navigationCapability = runtime.capabilities.find((capability) => capability.name === "navigation");
          const networkCapability = runtime.capabilities.find((capability) => capability.name === "network");
          const storageCapability = runtime.capabilities.find((capability) => capability.name === "storage");
          const cacheCapability = runtime.capabilities.find((capability) => capability.name === "cache");
          const updatesCapability = runtime.capabilities.find((capability) => capability.name === "updates");
          const syncCapability = runtime.capabilities.find((capability) => capability.name === "sync");
          const operationsCapability = runtime.capabilities.find((capability) => capability.name === "operations");
          const preferencesCapability = runtime.capabilities.find((capability) => capability.name === "preferences");
          let authStatus = authCapability && authCapability.available !== false ? "unknown" : "unavailable";
          let authRoleCount = 0;
          let authPermissionCount = 0;
          if (authCapability && authCapability.available !== false) {
            try {
              const snapshot = runtime.services.auth.getSnapshot();
              authStatus = snapshot.status;
              authRoleCount = snapshot.roles.length;
              authPermissionCount = snapshot.permissions.length;
            } catch {
              authStatus = "unavailable";
            }
          }
          return {
            status: moduleRuntime ? "healthy" : "degraded",
            message: moduleRuntime ? "Internal operations module is mounted." : "Internal operations module is not mounted.",
            details: {
              contract: "@dotcomrow/shell-contract",
              contractVersion: runtime.contract.version,
              migrationMode: "contract-only",
              authSource: "runtime.services.auth",
              authStatus,
              authRoleCount,
              authPermissionCount,
              platformGraphqlSource: "runtime.services.graphql",
              platformGraphqlAvailable: Boolean(graphqlCapability && graphqlCapability.available !== false),
              vmStatisticsHttpSource: "runtime.services.http:vm-statistics",
              vmStatisticsHttpAvailable: Boolean(httpCapability && httpCapability.available !== false),
              vmStatisticsGraphqlSource: "runtime.services.graphql:platform-graphql",
              runtimeStatusGraphqlSource: "runtime.services.graphql:platform-graphql",
              cloudBillingGraphqlSource: "runtime.services.graphql:platform-graphql",
              browserNotificationsSource: "runtime.services.notifications",
              browserNotificationsAvailable: Boolean(
                notificationsCapability && notificationsCapability.available !== false
              ),
              browserNotificationServiceWorkerOwner: "shell",
              toastsSource: "runtime.services.toasts",
              toastsAvailable: Boolean(toastsCapability && toastsCapability.available !== false),
              toastPresentationOwner: "shell",
              deviceSource: "runtime.services.device",
              deviceAvailable: Boolean(deviceCapability && deviceCapability.available !== false),
              navigationSource: "runtime.services.navigation",
              navigationAvailable: Boolean(navigationCapability && navigationCapability.available !== false),
              networkSource: "runtime.services.network",
              networkAvailable: Boolean(networkCapability && networkCapability.available !== false),
              storageSource: "runtime.services.storage",
              storageAvailable: Boolean(storageCapability && storageCapability.available !== false),
              storageMigrationMode: "contract-only",
              preferencesSource: "runtime.services.preferences:applications.internal",
              preferencesAvailable: Boolean(preferencesCapability && preferencesCapability.available !== false),
              cacheSource: "runtime.services.cache",
              cacheAvailable: Boolean(cacheCapability && cacheCapability.available !== false),
              authenticatedCachePolicy: "network-only",
              updatesSource: "runtime.services.updates",
              updatesAvailable: Boolean(updatesCapability && updatesCapability.available !== false),
              updateActivationPolicy: "user-controlled-and-dirty-state-guarded",
              syncSource: "runtime.services.sync",
              syncAvailable: Boolean(syncCapability && syncCapability.available !== false),
              automaticMutationReplay: false,
              operationsSource: "runtime.services.operations",
              operationsAvailable: Boolean(operationsCapability && operationsCapability.available !== false),
              operationsHandler: "platform-test-worker",
              operationsTransport: "graphql-transactional-outbox-kafka",
            },
          };
        },
        unmount,
      };
    },
  };
}

export const contractModuleDefinition = createContractModuleDefinition();
