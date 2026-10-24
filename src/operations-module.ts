import { mountInternalOperationsMfe } from "../preview/main";
import type { InternalOperationsAppHandle } from "../preview/main";
import type { CmsModuleStyleSpec, ModuleAsyncConfig, ModuleContext, ModuleFactory, ModuleRuntime } from "./contracts";

type ModuleRecord = Record<string, unknown>;

type MfeOperationsAsyncConfig = ModuleAsyncConfig;

type ChatProps = {
  title: string;
  inputPlaceholder: string;
  submitLabel: string;
  assistantLabel: string;
  maxMessages: number;
  requestCommand: string;
  security: {
    secured: boolean;
    requiredRole: string;
    unauthorizedMessage: string;
    hideWhenUnauthorized: boolean;
  };
  async: MfeOperationsAsyncConfig;
  graphql: {
    httpUrl: string;
    wsUrl: string;
    authToken: string;
    tokenExchange: {
      enabled: boolean;
      requestedAudience: string;
      requestedAudiences: string[];
      requestedScope: string;
      requestHasuraClaims: boolean;
      tokenUrl: string;
      clientId: string;
      exchangeUrl: string;
      appSlug: string;
    };
    submitMutation: string;
    submitVariables: Record<string, unknown>;
    submitRequestIdPath: string;
    streamSubscription: string;
    streamVariables: Record<string, unknown>;
    streamTextPath: string;
    streamDonePath: string;
    streamErrorPath: string;
    streamChunkMode: "append" | "replace";
    conversationId: string;
  };
};

const defaultAsyncConfig: MfeOperationsAsyncConfig = {
  enabled: false,
  mode: "none",
  requestChannel: "",
  responseChannel: "",
  correlationIdPath: "",
  request: {
    supported: false,
    defaultTimeoutMs: 30000,
    retry: {
      maxAttempts: 2,
      initialBackoffMs: 250,
      maxBackoffMs: 2000,
      jitter: true,
    },
  },
  stream: {
    supported: false,
    transport: "none",
    endpointRef: "",
    authMode: "inherit",
    reconnect: {
      maxAttempts: 10,
      initialBackoffMs: 500,
      maxBackoffMs: 10000,
      jitter: true,
    },
  },
  queue: {
    supported: false,
    maxInflight: 64,
    dropPolicy: "backpressure",
    orderingKey: "instance_id",
  },
};

export function getStyles(): CmsModuleStyleSpec[] {
  return [];
}

function asRecord(value: unknown): ModuleRecord | null {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    return value as ModuleRecord;
  }
  return null;
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "number") {
    return String(value);
  }
  return fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "string") {
    const normalized = value.toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) {
      return true;
    }
    if (["false", "0", "no", "off"].includes(normalized)) {
      return false;
    }
  }
  return fallback;
}

function asInteger(value: unknown, fallback: number, min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(min, Math.min(max, Math.round(value)));
  }
  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed)) {
      return Math.max(min, Math.min(max, parsed));
    }
  }
  return fallback;
}

function asStringArray(value: unknown): string[] {
  const output: string[] = [];
  if (!Array.isArray(value)) {
    return output;
  }
  for (const entry of value) {
    const next = asString(entry, "").trim();
    if (next) {
      output.push(next);
    }
  }
  return output;
}

function firstRecord(value: ModuleRecord | null, keys: string[]): ModuleRecord | null {
  for (const key of keys) {
    const candidate = asRecord(value?.[key]);
    if (candidate) {
      return candidate;
    }
  }
  return null;
}

function extractRegistryConfig(rawProps: ModuleRecord): ModuleRecord | null {
  const moduleRegistry =
    firstRecord(rawProps, ["moduleRegistry", "module_registry", "registry", "registryConfig", "moduleConfig"]) ||
    asRecord(rawProps.properties) ||
    null;
  return moduleRegistry;
}

function extractVmStatsConfig(rawProps: ModuleRecord): ModuleRecord | null {
  const vmStats =
    firstRecord(rawProps, [
      "vmStats",
      "vm_stats",
      "vmStatsConfig",
      "vm_stats_config",
      "vmStatsService",
      "vm_stats_service",
    ]) ||
    asRecord((asRecord(rawProps.properties) ?? {}).vmStats) ||
    asRecord((asRecord(rawProps.properties) ?? {}).vm_stats) ||
    null;
  return vmStats;
}

function extractRuntimeStatusConfig(rawProps: ModuleRecord): ModuleRecord | null {
  const runtimeStatus =
    firstRecord(rawProps, [
      "runtimeStatus",
      "runtime_status",
      "runtimeStatusConfig",
      "runtime_status_config",
      "runtimeStatusService",
      "runtime_status_service",
    ]) ||
    asRecord((asRecord(rawProps.properties) ?? {}).runtimeStatus) ||
    asRecord((asRecord(rawProps.properties) ?? {}).runtime_status) ||
    null;
  return runtimeStatus;
}

function extractCloudBillingConfig(rawProps: ModuleRecord): ModuleRecord | null {
  const cloudBilling =
    firstRecord(rawProps, [
      "cloudBilling",
      "cloud_billing",
      "billing",
      "billingConfig",
      "billingService",
      "cloudBillingService",
    ]) ||
    asRecord((asRecord(rawProps.properties) ?? {}).cloudBilling) ||
    asRecord((asRecord(rawProps.properties) ?? {}).cloud_billing) ||
    asRecord((asRecord(rawProps.properties) ?? {}).billing) ||
    null;
  return cloudBilling;
}

function extractPlatformDeployConfig(rawProps: ModuleRecord): ModuleRecord | null {
  const platformDeploy =
    firstRecord(rawProps, [
      "platformDeploy",
      "platform_deploy",
      "platformManagement",
      "platform_management",
      "organizationManagement",
      "organization_management",
    ]) ||
    asRecord((asRecord(rawProps.properties) ?? {}).platformDeploy) ||
    asRecord((asRecord(rawProps.properties) ?? {}).platform_deploy) ||
    asRecord((asRecord(rawProps.properties) ?? {}).platformManagement) ||
    asRecord((asRecord(rawProps.properties) ?? {}).platform_management) ||
    asRecord((asRecord(rawProps.properties) ?? {}).organizationManagement) ||
    asRecord((asRecord(rawProps.properties) ?? {}).organization_management) ||
    null;
  return platformDeploy;
}

function asAsyncMode(value: unknown): MfeOperationsAsyncConfig["mode"] {
  const normalized = asString(value).trim().toLowerCase();
  if (normalized === "request-response" || normalized === "subscribe" || normalized === "mixed") {
    return normalized;
  }
  if (normalized === "graphql-stream" || normalized === "kafka-graphql-bridge") {
    return normalized;
  }
  return "none";
}

function asStreamTransport(value: unknown, fallback: string): MfeOperationsAsyncConfig["stream"]["transport"] {
  const normalized = asString(value, fallback).toLowerCase();
  if (normalized === "none" || normalized === "graphql-ws" || normalized === "sse" || normalized === "webhook" || normalized === "kafka-bridge") {
    return normalized;
  }
  return fallback === "graphql-ws" || fallback === "sse" || fallback === "webhook" || fallback === "kafka-bridge" || fallback === "none"
    ? (fallback as MfeOperationsAsyncConfig["stream"]["transport"])
    : "none";
}

function asDropPolicy(value: unknown, fallback: string): MfeOperationsAsyncConfig["queue"]["dropPolicy"] {
  const normalized = asString(value, fallback).toLowerCase();
  if (normalized === "backpressure" || normalized === "drop-oldest" || normalized === "drop-newest") {
    return normalized;
  }
  return fallback === "backpressure" || fallback === "drop-oldest" || fallback === "drop-newest"
    ? (fallback as MfeOperationsAsyncConfig["queue"]["dropPolicy"])
    : "backpressure";
}

function asAuthMode(value: unknown, fallback: string): MfeOperationsAsyncConfig["stream"]["authMode"] {
  const normalized = asString(value, fallback).toLowerCase();
  if (normalized === "inherit" || normalized === "token" || normalized === "mtls" || normalized === "none") {
    return normalized;
  }
  return fallback === "inherit" || fallback === "token" || fallback === "mtls" || fallback === "none"
    ? (fallback as MfeOperationsAsyncConfig["stream"]["authMode"])
    : "inherit";
}

export function normalizeAsyncConfig(
  value: unknown,
  inherited: MfeOperationsAsyncConfig = defaultAsyncConfig,
): MfeOperationsAsyncConfig {
  const record = asRecord(value) ?? {};
  const request = asRecord(record.request) ?? {};
  const stream = asRecord(record.stream) ?? {};
  const queue = asRecord(record.queue) ?? {};
  const requestRetry = asRecord(request.retry) ?? {};
  const streamReconnect = asRecord(stream.reconnect) ?? {};
  const baseMode = asAsyncMode(record.mode ?? inherited.mode);
  const streamTransportFallback = baseMode === "kafka-graphql-bridge" ? "kafka-bridge" : inherited.stream.transport;

  return {
    enabled: asBoolean(record.enabled, inherited.enabled),
    mode: baseMode,
    requestChannel: asString(record.requestChannel || record.request_channel, inherited.requestChannel),
    responseChannel: asString(record.responseChannel || record.response_channel, inherited.responseChannel),
    correlationIdPath: asString(record.correlationIdPath || record.correlation_id_path, inherited.correlationIdPath),
    request: {
      supported: asBoolean(request.supported, inherited.request.supported),
      defaultTimeoutMs: asInteger(request.defaultTimeoutMs, inherited.request.defaultTimeoutMs, 1, 600000),
      retry: {
        maxAttempts: asInteger(requestRetry.maxAttempts, inherited.request.retry.maxAttempts, 0, 100),
        initialBackoffMs: asInteger(requestRetry.initialBackoffMs, inherited.request.retry.initialBackoffMs, 0, 600000),
        maxBackoffMs: asInteger(requestRetry.maxBackoffMs, inherited.request.retry.maxBackoffMs, 0, 600000),
        jitter: asBoolean(requestRetry.jitter, inherited.request.retry.jitter),
      },
    },
    stream: {
      supported: asBoolean(stream.supported, inherited.stream.supported),
      transport: asStreamTransport(stream.transport, streamTransportFallback),
      endpointRef: asString(stream.endpointRef, inherited.stream.endpointRef),
      authMode: asAuthMode(stream.authMode, inherited.stream.authMode),
      reconnect: {
        maxAttempts: asInteger(streamReconnect.maxAttempts, inherited.stream.reconnect.maxAttempts, 0, 100),
        initialBackoffMs: asInteger(streamReconnect.initialBackoffMs, inherited.stream.reconnect.initialBackoffMs, 0, 600000),
        maxBackoffMs: asInteger(streamReconnect.maxBackoffMs, inherited.stream.reconnect.maxBackoffMs, 0, 600000),
        jitter: asBoolean(streamReconnect.jitter, inherited.stream.reconnect.jitter),
      },
    },
    queue: {
      supported: asBoolean(queue.supported, inherited.queue.supported),
      maxInflight: asInteger(queue.maxInflight, inherited.queue.maxInflight, 1, 10000),
      dropPolicy: asDropPolicy(queue.dropPolicy, inherited.queue.dropPolicy),
      orderingKey: asString(queue.orderingKey, inherited.queue.orderingKey),
    },
  };
}

export function resolveChatProps(rawProps: unknown, inheritedAsync?: MfeOperationsAsyncConfig): ChatProps {
  const normalizedAsync = normalizeAsyncConfig(asRecord(rawProps)?.async, inheritedAsync);
  return {
    title: "Internal Operations MFE",
    inputPlaceholder: "Use module and auth gateway management actions",
    submitLabel: "Submit",
    assistantLabel: "Operations",
    maxMessages: 100,
    requestCommand: "mfe.internal.operations.send",
    security: {
      secured: false,
      requiredRole: "",
      unauthorizedMessage: "",
      hideWhenUnauthorized: false,
    },
    async: normalizedAsync,
    graphql: {
      httpUrl: "",
      wsUrl: "",
      authToken: "",
      tokenExchange: {
        enabled: false,
        requestedAudience: "",
        requestedAudiences: asStringArray(asRecord(rawProps)?.graphqlRequestedAudiences),
        requestedScope: "",
        requestHasuraClaims: false,
        tokenUrl: "",
        clientId: "",
        exchangeUrl: "",
        appSlug: "",
      },
      submitMutation: "",
      submitVariables: {},
      submitRequestIdPath: "",
      streamSubscription: "",
      streamVariables: {},
      streamTextPath: "",
      streamDonePath: "",
      streamErrorPath: "",
      streamChunkMode: "append",
      conversationId: "",
    },
  };
}

export const createModule: ModuleFactory = (ctx: ModuleContext): ModuleRuntime => {
  let mountRoot = ctx.hostElement;
  let mounted: InternalOperationsAppHandle | null = null;

  const getMountProps = () => asRecord(ctx.props) ?? {};
  const getRegistryProps = () => {
    const props = getMountProps();
    return {
      moduleRegistry: extractRegistryConfig(props),
      vmStats: extractVmStatsConfig(props),
      runtimeStatus: extractRuntimeStatusConfig(props),
      cloudBilling: extractCloudBillingConfig(props),
      platformDeploy: extractPlatformDeployConfig(props),
    };
  };

  const unmountInternal = () => {
    if (mounted) {
      mounted.unmount();
      mounted = null;
    }
  };

  return {
    init(input) {
      if (input?.props) {
        const nextProps = asRecord(input.props);
        if (nextProps) {
          ctx.props = nextProps;
        }
      }
    },
    mount(input) {
      mountRoot = input.element ?? mountRoot;
      if (!mountRoot) {
        return;
      }
      unmountInternal();
      mounted = mountInternalOperationsMfe(mountRoot, getRegistryProps(), ctx.contractRuntime);
    },
    update(input) {
      if (input?.props) {
        const nextProps = asRecord(input.props);
        if (nextProps) {
          ctx.props = nextProps;
        }
      }
      if (!mountRoot) {
        return;
      }
      unmountInternal();
      mounted = mountInternalOperationsMfe(mountRoot, getRegistryProps(), ctx.contractRuntime);
    },
    unmount() {
      unmountInternal();
      if (mountRoot) {
        mountRoot.innerHTML = "";
      }
    },
    suspend() {
      unmountInternal();
    },
    resume() {
      if (!mountRoot) {
        return;
      }
      mounted = mountInternalOperationsMfe(mountRoot, getRegistryProps(), ctx.contractRuntime);
    },
    async handleCommand() {
      return { ok: false, error: "Commands are not supported in this module runtime." };
    },
  };
};
