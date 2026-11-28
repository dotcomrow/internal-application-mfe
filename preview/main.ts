// Internal operations shell for the internal-application-mfe workspace.
// Mobile-first shell with compact navigation and CRUD for auth gateway accounts + MFE inventory.

import { INTERNAL_OPERATIONS_UI_STYLES } from "./styles";
import {
  notificationTestRequestPreferences,
  type NotificationTestTargetType,
} from "./notification-request-preferences";
import { createScopedPreferences } from "../src/scoped-preferences";
import {
  loadPreferencesUntilAvailable,
  persistPreferencesIndependently,
} from "../src/decoupled-preferences";
import type {
  AuthSnapshot,
  ContractErrorCode,
  DeviceSnapshot,
  HttpBody,
  HttpRequest,
  JsonObject,
  JsonValue,
  NavigationTarget,
  NetworkSnapshot,
  NotificationContext,
  OperationReceipt,
  OperationRequest,
  RealtimeSubscription,
  ShellRuntimeV1,
  SyncOperation,
  SyncReceipt,
} from "@dotcomrow/shell-contract";

type ViewId =
  | "overview"
  | "system-status"
  | "runtime-status"
  | "billing"
  | "auth-gateways"
  | "mfe-management"
  | "organization"
  | "deployments"
  | "notifications"
  | "templates"
  | "sync-lab"
  | "operations-lab"
  | "realtime-lab"
  | "preferences";
type GatewayKind = "internal" | "external";
type AccountStatus = "active" | "disabled" | "pending";
type RegistryChannel = "all" | "preview" | "prod";
type PublishChannel = "preview" | "prod";
type VmHealthState = "healthy" | "warning" | "critical";
type AuthAppFilter = "all" | "enabled" | "disabled";
type VmStatsServiceStateFilter = "running" | "all";
type VmStatsLogRange = "today" | "all";
type SystemStatusDetailTab = "storage" | "hardware" | "services" | "ports" | "logs" | "sections";
type CloudBillingProvider = "aws" | "azure" | "gcp" | "oci" | "generic" | "other";
type CloudBillingStatus = "healthy" | "watch" | "over-budget" | "unknown";
type PlatformRealm = "internal" | "external";
type PlatformAppStatus = "draft" | "active" | "suspended" | "archived";
type PlatformDeploymentStatus =
  | "not_deployed"
  | "queued"
  | "deploying"
  | "deployed"
  | "failed"
  | "destroying"
  | "destroyed";
type PlatformDeploymentStrategy = "terraform_cloud" | "local_terraform";
type PlatformOperationType = "create" | "update" | "redeploy" | "delete" | "destroy";
type PlatformOperationStatus = "queued" | "running" | "succeeded" | "failed" | "canceled";
type PlatformNotificationFallbackChannel = "email" | "sms";
type PlatformNotificationChannel = "browser_push" | PlatformNotificationFallbackChannel;
type PlatformNotificationTestProviderKey = "web-push:browser_push" | "smtp:default";
type PlatformNotificationPresentationPreset =
  | "basic"
  | "click_url"
  | "multiple_actions"
  | "image"
  | "success"
  | "warning"
  | "error"
  | "full";
type PlatformNotificationPreferenceProviderKey = PlatformNotificationTestProviderKey | "sms:default";
type PlatformNotificationsPanel = "test" | "subscriptions";
type PlatformNotificationTemplatesPanel = "list" | "editor";
type PlatformDeploymentsPanel = "apps" | "workspace" | "activity";
type GitHubSourceAuthMode = "token" | "github_app";
type UserPreferenceSortOrder = "newest_first" | "oldest_first";
type UserNotificationDeviceTarget = "" | "favorite_device" | "all_devices";
type ResolvedNotificationDeviceTarget = "current_device" | Exclude<UserNotificationDeviceTarget, "">;

type PlatformDeploySecretsInput = {
  tfe_token: string;
  tfe_agent_pool_id: string;
  tfe_organization: string;
  cloudflare_token: string;
  cloudflare_account_id: string;
  cloudflare_zone_id: string;
  github_auth_mode: GitHubSourceAuthMode;
  github_token: string;
  github_app_id: string;
  github_app_installation_id: string;
  github_app_private_key: string;
};

type PlatformDeploySecretsFeedback = {
  message: string;
  tone: "info" | "error" | "success";
};

type PlatformNotificationTestProvider = {
  key: PlatformNotificationTestProviderKey;
  label: string;
  channel: PlatformNotificationChannel;
  eventKey: string;
  notificationKey: string;
  purpose: string;
  targetTypes: PlatformNotificationTestTargetType[];
};

type PlatformNotificationPreferenceProvider = {
  key: PlatformNotificationPreferenceProviderKey;
  label: string;
  channel: PlatformNotificationChannel;
  summary: string;
};

type UserPreferences = {
  notifications: {
    primaryProviderKey: PlatformNotificationPreferenceProviderKey;
    fallbackProviderKey: PlatformNotificationPreferenceProviderKey | "";
    browserPushDeviceTarget: UserNotificationDeviceTarget;
  };
  sorting: {
    searchResultsDateOrder: UserPreferenceSortOrder;
  };
  updatedAt: string;
};

type ResolvedNotificationPreferences = {
  primary_provider_key: PlatformNotificationPreferenceProviderKey;
  fallback_provider_key: PlatformNotificationPreferenceProviderKey | null;
  provider_order: PlatformNotificationPreferenceProviderKey[];
  channel_order: PlatformNotificationChannel[];
  fallback_channels: PlatformNotificationFallbackChannel[];
  browser_push_device_target: ResolvedNotificationDeviceTarget;
};

type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface AuthGatewayAccount {
  id: string;
  username: string;
  email: string;
  displayName: string;
  role: string;
  status: AccountStatus;
  lastActive: string;
  notes: string;
  updatedAt: string;
}

interface RegistryModuleSummary {
  module_key: string;
  provider: string | null;
  component_type: string | null;
  latest_version_preview: string | null;
  latest_version_prod: string | null;
  latest_published_at_preview: string | null;
  latest_published_at_prod: string | null;
  versions_total: number;
  updated_at: string;
}

interface RegistryModuleVersion {
  module_key: string;
  module_version: string;
  channel: PublishChannel;
  bundle_url: string;
  manifest_url: string;
  published_at: string | null;
  provider: string | null;
  component_type: string | null;
  release: Record<string, unknown>;
  definition_ref: Record<string, unknown>;
  seed_ref: Record<string, unknown>;
  definition: Record<string, unknown>;
  seed: Record<string, unknown>;
  checksums: Record<string, unknown>;
  screenshots: unknown[];
  integrations: unknown;
  parameters: unknown;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

interface RegistryModuleDetails {
  module: RegistryModuleSummary;
  versions: RegistryModuleVersion[];
  latest_preview: RegistryModuleVersion | null;
  latest_prod: RegistryModuleVersion | null;
  versions_total: number;
  versions_limit: number;
  versions_offset: number;
}

interface RegistryModuleResponse {
  module: RegistryModuleSummary;
  versions: RegistryModuleVersion[];
  latest_preview: RegistryModuleVersion | null;
  latest_prod: RegistryModuleVersion | null;
  versions_total?: number;
  versions_limit?: number | null;
  versions_offset?: number;
}

interface RegistryModuleListResponse {
  items: RegistryModuleSummary[];
  total: number;
  channel: RegistryChannel;
  query: string;
  limit: number;
  offset: number;
}

interface RegistryAuthGatewayApp {
  slug: string;
  display_name: string;
  base_url: string;
  base_urls: string[];
  enabled: boolean;
  module_key: string | null;
  created_at: string;
  updated_at: string;
}

interface RegistryAuthGatewayAppListResponse {
  items: RegistryAuthGatewayApp[];
  total: number;
  enabled: AuthAppFilter;
  limit: number;
  offset: number;
}

interface RegistryAuthGatewayAppUpsertPayload {
  slug: string;
  display_name: string;
  base_url: string;
  base_urls: string[];
  enabled: boolean;
  module_key?: string;
}

interface RegistryAuthGatewayAppUpsertResponse {
  ok: boolean;
  app: RegistryAuthGatewayApp;
}

interface RegistryAuthGatewayOwnedAppsDeletePayload {
  module_key: string;
  apps: Array<{
    slug: string;
    base_url: string;
  }>;
}

interface RegistryAuthGatewayOwnedAppsDeleteResponse {
  ok: boolean;
  result: {
    module_key: string;
    requested_slugs: string[];
    deleted: number;
  };
}

interface VmSystemProfile {
  id: string;
  name: string;
  hostname: string;
  provider: string;
  region: string;
  role: string;
  environment: string;
  cpuCores: number;
  memoryGb: number;
  diskGb: number;
  critical: boolean;
  notes: string;
}

type VmServiceRuntimeState = "running" | "degraded" | "stopped";
type VmServiceLogSeverity = "info" | "warn" | "error";

interface VmSystemService {
  id: string;
  name: string;
  status: VmServiceRuntimeState;
  command: string;
  pid: number;
  description: string;
}

interface VmServiceLogLine {
  timestamp: string;
  severity: VmServiceLogSeverity;
  message: string;
}

interface VmListeningPort {
  protocol: "tcp" | "udp";
  localAddress: string;
  port: number;
  serviceId: string;
  processName: string;
  pid: number;
  description: string;
}

interface VmProcessInfo {
  pid: number;
  ppid: number;
  user: string;
  command: string;
  cpuPercent: number;
  memoryPercent: number;
  state: string;
  elapsed: string;
}

interface VmLogFile {
  path: string;
  name: string;
  sizeBytes: number;
  modifiedAt: string;
}

interface VmStorageMount {
  filesystem: string;
  mountpoint: string;
  sizeGb: number;
  usedGb: number;
  availableGb: number;
  usedPercent: number;
  inodePercent: number;
  health: VmHealthState;
}

interface VmStorageInventoryMount {
  mountpoint: string;
  source: string;
  fstype: string;
  options: string;
  sizeGb?: number;
  usedGb?: number;
  availableGb?: number;
  usedPercent?: number;
}

type VmHardwareInfo = Record<string, unknown>;
type VmHardwareSummary = {
  cpuModel: string;
  cpuTopology: string;
  platform: string;
  kernel: string;
  virtualization: string;
  pciDevices: string;
  usb: string;
  blockDevices: string;
  networkInterfaces: string;
  flags: string;
  rawDetail: string;
};
type VmHardwareTreeNode = {
  id: string;
  label: string;
  meta?: string;
  details?: unknown;
  children?: VmHardwareTreeNode[];
};

interface VmSystemStats {
  systemId: string;
  collectedAt: string;
  status: VmHealthState;
  cpuPercent: number;
  loadAverage: number;
  memoryPercent: number;
  diskPercent: number;
  swapPercent: number;
  swapTotalGb?: number;
  networkInMbps: number;
  networkOutMbps: number;
  storageUsedGb: number;
  storageTotalGb: number;
  storageUsedPercent: number;
  storageInodePercent: number;
  dbSessions: number;
  sshSessions: number;
  processCount: number;
  processes?: VmProcessInfo[];
  storageMounts: VmStorageMount[];
  storageInventory: VmStorageInventoryMount[];
  hardware: VmHardwareInfo | null;
  services: VmSystemService[];
  listeningPorts: VmListeningPort[];
  logFiles: VmLogFile[];
  logFileContents: Record<string, VmServiceLogLine[]>;
  serviceLogs: Record<string, VmServiceLogLine[]>;
  uptimeHours: number;
}

type GraphQLErrorExtensionsUpstream = {
  http_status_code?: number;
  status?: number;
  url?: string;
  message?: string;
  [key: string]: unknown;
};

type GraphQLErrorPayload = {
  message?: string;
  extensions?: {
    code?: string;
    path?: string;
    upstream?: GraphQLErrorExtensionsUpstream | Record<string, unknown> | null;
    [key: string]: unknown;
  };
};

type GraphQLEnvelope<TData> = {
  data?: TData;
  errors?: GraphQLErrorPayload[];
};

type VmStatsActionAttemptResult = {
  ok: true;
  payload: GraphQLHasuraResult;
  actionName: string;
  attemptedField: string;
} | {
  ok: false;
  message: string;
  missingField: boolean;
  actionName: string;
  attemptedField: string;
};

type GraphQLArg = {
  name: string;
};

type GraphQLFieldTypeRef = {
  kind: string;
  name?: string;
  ofType?: GraphQLFieldTypeRef;
};

type GraphQLSchemaField = {
  name: string;
  args: GraphQLArg[];
  type: GraphQLFieldTypeRef;
};

type GraphQLIntrospectionTypeFields = {
  fields: GraphQLSchemaField[];
};

type GraphQLIntrospectionPayload = {
  data?: {
    __schema?: {
      mutationType?: GraphQLIntrospectionTypeFields;
      queryType?: GraphQLIntrospectionTypeFields;
    };
  };
};

type GraphQLSystemTarget = {
  system_id?: string;
  ssh_host?: string | null;
  db_host?: string;
  db_port?: number;
  has_db_password?: boolean;
};

type VmStatsCollectorResult = {
  id: string;
  status: string;
  payload?: Record<string, unknown> | null;
};

type VmStatsSystemRecord = {
  id: string;
  name: string;
  ssh_host?: string | null;
  db_host?: string | null;
  db_port?: number | null;
  sections?: unknown[];
  provider?: string;
  region?: string;
  role?: string;
  environment?: string;
  notes?: string;
  cpuCores?: number;
  memoryGb?: number;
  diskGb?: number;
  critical?: boolean;
};

type VmStatsSystemListEnvelope = {
  systems?: VmStatsSystemRecord[];
};

type GraphQLHasuraResult = {
  all_ok?: boolean;
  requested?: string[];
  ran_at?: string;
  target?: GraphQLSystemTarget;
  results?: VmStatsCollectorResult[];
  collectors?: VmStatsCollectorResult[];
  snapshot?: VmStatsSnapshot;
};

type GraphQLVmStatsSystemsResult = GraphQLHasuraResult & {
  systems?: VmStatsSystemRecord[];
};

type RuntimeCanarySeverity = "healthy" | "warning" | "critical" | "unknown";
type RuntimeCanaryRunStatus = "running" | "succeeded" | "failed" | "skipped";

type RuntimeCanaryDefinition = {
  key: string;
  name: string;
  domain: string;
  status: string;
  description?: string | null;
  enabled: boolean;
  impact_level: string;
  schedule_hint?: string | null;
  max_frequency_seconds?: number | null;
  timeout_ms?: number | null;
  sort?: number | null;
};

type RuntimeCanaryRun = {
  id: string;
  definition_key: string;
  trigger_source: string;
  status: RuntimeCanaryRunStatus | string;
  severity: RuntimeCanarySeverity | string;
  started_at: string;
  completed_at?: string | null;
  duration_ms?: number | null;
  summary?: string | null;
  details_json?: Record<string, unknown> | null;
  evidence_json?: Record<string, unknown> | null;
  error?: string | null;
  request_id?: string | null;
};

type RuntimeCanaryStep = {
  id?: string;
  run_id: string;
  definition_key: string;
  step_key: string;
  name: string;
  status: RuntimeCanaryRunStatus | string;
  severity: RuntimeCanarySeverity | string;
  started_at: string;
  completed_at?: string | null;
  duration_ms?: number | null;
  summary?: string | null;
  details_json?: Record<string, unknown> | null;
  error?: string | null;
  sort?: number | null;
};

type RuntimeCanarySummaryItem = {
  definition: RuntimeCanaryDefinition;
  latest_run: RuntimeCanaryRun | null;
};

type RuntimeCanarySummary = {
  ok: boolean;
  generated_at: string;
  counts: {
    definitions: number;
    enabled: number;
    healthy: number;
    warning: number;
    critical: number;
    unknown: number;
  };
  items: RuntimeCanarySummaryItem[];
};

type RuntimeCanaryRunDetail = {
  ok: boolean;
  run: RuntimeCanaryRun | null;
  steps: RuntimeCanaryStep[];
};

type VmStatsSnapshot = {
  system_id?: string;
  systemId?: string;
  ran_at?: string;
  collectedAt?: string;
  status?: VmHealthState | string;
  cpuPercent?: number;
  loadAverage?: number;
  memoryPercent?: number;
  swapPercent?: number;
  swapTotalGb?: number;
  diskPercent?: number;
  networkInMbps?: number;
  networkOutMbps?: number;
  storageUsedGb?: number;
  storageTotalGb?: number;
  storageUsedPercent?: number;
  storageInodePercent?: number;
  dbSessions?: number;
  sshSessions?: number;
  processCount?: number;
  processes?: VmProcessInfo[];
  storageMounts?: VmStorageMount[];
  storageInventory?: VmStorageInventoryMount[];
  hardware?: VmHardwareInfo | null;
  services?: VmSystemService[];
  listeningPorts?: VmListeningPort[];
  logFiles?: VmLogFile[];
  logFileContents?: Record<string, VmServiceLogLine[]>;
  serviceLogs?: Record<string, VmServiceLogLine[]>;
  uptimeHours?: number;
};

type VmStatsSnapshotEnvelope = {
  all_ok?: boolean;
  requested?: string[];
  ran_at?: string;
  target?: GraphQLSystemTarget;
  snapshot?: VmStatsSnapshot;
  results?: VmStatsCollectorResult[];
  collectors?: VmStatsCollectorResult[];
};

type VmStatsSectionDefinition = {
  id: string;
  description: string;
  collectors: string[];
  cadence: string;
};

interface VmMonitoringService {
  listSystems(): Promise<VmSystemProfile[]>;
  fetchLatestStats(systemId: string, sections?: string): Promise<VmSystemStats>;
}

interface VmStatsServiceConfig {
  baseUrl: string;
  systemsPath: string;
  snapshotPath: string;
  actionPath: string;
  graphqlEndpoint: string;
  hasuraActionName: string;
  hasuraActionCandidates: string[];
  requestTimeoutMs: number;
  sections: string;
  useGraphql: boolean;
}

interface RuntimeStatusServiceConfig {
  hasuraActionName: string;
  hasuraActionCandidates: string[];
  requestTimeoutMs: number;
}

interface CloudBillingServiceConfig {
  baseUrl: string;
  summaryPath: string;
  graphqlEndpoint: string;
  hasuraActionName: string;
  hasuraActionCandidates: string[];
  services: string[];
  currency: string;
  lookbackDays: number;
  requestTimeoutMs: number;
  allowLocalFallback: boolean;
}

interface CloudBillingCostBreakdown {
  label: string;
  amount: number;
  currency: string;
  percent: number;
}

interface CloudBillingServiceCost {
  serviceId: string;
  name: string;
  provider: CloudBillingProvider;
  providerLabel: string;
  accountRef: string;
  region: string;
  environment: string;
  owner: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
  monthToDateCost: number;
  forecastCost: number;
  previousMonthCost: number;
  budgetMonthly: number;
  dailyAverageCost: number;
  costChangePercent: number;
  status: CloudBillingStatus;
  lastUpdated: string;
  breakdown: CloudBillingCostBreakdown[];
}

interface CloudBillingProviderTotal {
  provider: CloudBillingProvider;
  providerLabel: string;
  currency: string;
  monthToDateCost: number;
  forecastCost: number;
  budgetMonthly: number;
  serviceCount: number;
}

interface CloudBillingSummary {
  ok: boolean;
  generatedAt: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
  totals: {
    monthToDateCost: number;
    forecastCost: number;
    previousMonthCost: number;
    budgetMonthly: number;
    dailyAverageCost: number;
  };
  providerTotals: CloudBillingProviderTotal[];
  services: CloudBillingServiceCost[];
  warnings: string[];
}

interface MfeRegistryConfig {
  baseUrl: string;
  query: string;
  channel: RegistryChannel;
  selectedModuleKey: string | null;
  pageSize: number;
  offset: number;
  versionPageSize: number;
  versionOffset: number;
}

interface AuthGatewayBackendConfig {
  baseUrl: string;
  appsPath: string;
  appPath: string;
  upsertPath: string;
  deleteOwnedPath: string;
}

interface PlatformManagementConfig {
  graphqlEndpoint: string;
  defaultDomain: string;
  defaultCloudProvider: string;
  defaultDeploymentStrategy: PlatformDeploymentStrategy;
  defaultTemplateSourceRepo: string;
  defaultTemplateRef: string;
  productionHostnamePattern: string;
  previewHostnamePattern: string;
  requestTimeoutMs: number;
  notificationBrowserSubscriptionSearchActionName: string;
  notificationBrowserSubscriptionBrowseActionName: string;
  notificationBrowserSubscriptionStatsActionName: string;
  notificationFallbackChannels: PlatformNotificationFallbackChannel[];
}

interface PlatformBrowserNotificationContext {
  context_id: string;
  thread_id: string;
  notification_app_id: string;
  requested_at: string;
  preferred_channels: PlatformNotificationChannel[];
  fallback_channels: PlatformNotificationFallbackChannel[];
  notification_preferences: ResolvedNotificationPreferences;
  user: {
    user_id: string;
    email: string;
    phone: string;
    display_name: string;
  };
  browser_push: {
    supported: boolean;
    available: boolean;
    reason: string;
    permission: NotificationPermission | "unsupported";
    secure_context: boolean;
    service_worker_supported: boolean;
    push_manager_supported: boolean;
    notification_supported: boolean;
    service_worker_ready: boolean;
    browser_installation_id: string;
    subscription_id: string | null;
    registration_status: "not_attempted" | "registered" | "failed";
    registration_error: string | null;
  };
}

interface PlatformOrganization {
  id: string;
  organization_key: string;
  name: string;
  status: string;
  description: string;
  default_domain: string;
  default_keycloak_realm: PlatformRealm;
  default_cloud_provider: string;
  settings_json: Record<string, unknown>;
  date_created: string;
  date_updated: string | null;
}

interface PlatformApp {
  id: string;
  organization_id: string | null;
  organization_label: string;
  app_key: string;
  display_name: string;
  status: PlatformAppStatus;
  site_key: string;
  keycloak_realm: PlatformRealm;
  cloud_provider: string;
  deployment_strategy: PlatformDeploymentStrategy;
  deployment_status: PlatformDeploymentStatus;
  domain: string;
  production_hostname: string;
  preview_hostname: string;
  production_url: string;
  preview_url: string;
  cache_refresh_enabled: boolean;
  production_cache_refresh_url: string;
  preview_cache_refresh_url: string;
  app_auth_slug_production: string;
  app_auth_slug_preview: string;
  terraform_workspace_production: string;
  terraform_workspace_preview: string;
  terraform_project: string;
  template_source_repo: string;
  template_ref: string;
  template_commit_sha: string;
  last_deployed_at: string | null;
  deployed_app_version: string | null;
  last_error: string;
  config_json: Record<string, unknown>;
  date_created: string;
  date_updated: string | null;
}

interface PlatformAppOperation {
  id: string;
  app_id: string;
  app_label: string;
  operation_type: PlatformOperationType;
  status: PlatformOperationStatus;
  execution_provider: PlatformDeploymentStrategy;
  requested_at: string;
  started_at: string | null;
  finished_at: string | null;
  terraform_workspace: string;
  terraform_run_id: string;
  terraform_run_url: string;
  input_json: Record<string, unknown>;
  result_json: Record<string, unknown>;
  error_message: string;
  log_excerpt: string;
  date_created: string;
  date_updated: string | null;
}

interface PlatformOperationTimelineItem {
  key?: string;
  label: string;
  detail: string;
  status: "pending" | "running" | "succeeded" | "failed";
  timestamp: string | null;
  finishedAt?: string | null;
  durationMs?: number | null;
  meta?: PlatformOperationDetailMetaItem[];
  result_json?: Record<string, unknown>;
  error_message?: string;
  log_excerpt?: string;
}

interface PlatformOperationDetailMetaItem {
  label: string;
  value: string;
  href?: string;
}

interface PlatformAppOperationStep {
  id: string;
  operation_id: string;
  app_id: string;
  step_key: string;
  step_label: string;
  status: PlatformOperationStatus;
  sequence: number;
  message: string;
  result_json: Record<string, unknown>;
  error_message: string;
  log_excerpt: string;
  started_at: string | null;
  finished_at: string | null;
  duration_ms: number | null;
  date_created: string;
  date_updated: string | null;
}

interface PlatformDeployQueueResponse {
  ok: boolean;
  app_id: string;
  operation_id: string;
  job_name?: string | null;
  operation_type?: PlatformOperationType;
  requested_operation_type?: PlatformOperationType;
  status?: PlatformOperationStatus;
  active?: boolean;
  duplicate?: boolean;
  idempotent?: boolean;
  message?: string;
}

interface PlatformCancelOperationResponse {
  ok: boolean;
  operation_id: string;
  app_id?: string | null;
  operation_type: PlatformOperationType;
  status: PlatformOperationStatus;
  active: boolean;
  canceled: boolean;
  idempotent: boolean;
  message?: string;
}

type PlatformAppConfirmationAction = "update" | "delete" | "cancel";

interface PlatformAppConfirmationDialogState {
  action: PlatformAppConfirmationAction;
  appId: string;
  operationId?: string;
  onConfirm?: () => Promise<void> | void;
}

interface PlatformNotificationQueueResponse {
  ok: boolean;
  duplicate: boolean;
  notification_request_id: string;
  status: string;
  correlation_id: string;
  queue_topic: string;
}

type PlatformNotificationSubscriptionSearchField = "all" | "id" | "user_id" | "email" | "display_name";
type PlatformNotificationSubscriptionSearchStatus = "idle" | "searching" | "done" | "error";
type PlatformNotificationSubscriptionBrowseField = PlatformNotificationSubscriptionSearchField | "browser_installation_id" | "source";
type PlatformNotificationSubscriptionBrowseStatus = "idle" | "loading" | "done" | "error";
type PlatformNotificationSubscriptionDateField = "last_seen_at" | "date_created" | "date_updated" | "expiration_time";
type PlatformNotificationSubscriptionDatePreset = "all" | "last_hour" | "last_24_hours" | "today" | "this_week" | "last_7_days" | "custom";
type PlatformNotificationSubscriptionBooleanFilter = "any" | "yes" | "no";
type PlatformNotificationSubscriptionDateBucket = "hour" | "day" | "week";
type PlatformNotificationTemplateStatus = "draft" | "published" | "active" | "archived";
type PlatformNotificationTemplateLoadStatus = "idle" | "loading" | "ready" | "saving" | "error";
type PlatformNotificationTemplateFormMode = "existing" | "new";

interface PlatformNotificationBrowserSubscriptionSearchResult {
  id: string;
  browser_installation_id: string;
  user_id: string;
  user_email: string;
  is_preferred: boolean;
  is_notification_target: boolean;
  browser_push_device_target: ResolvedNotificationDeviceTarget | "";
  display_name: string;
  user_agent: string;
  source: string;
  organization_id: string;
  app_id: string;
  status: string;
  permission: string;
  last_seen_at: string;
  date_created: string;
  date_updated: string;
}

interface PlatformNotificationBrowserSubscriptionBrowseResult extends PlatformNotificationBrowserSubscriptionSearchResult {
  has_endpoint: boolean;
  endpoint_hash_prefix: string;
  expiration_time: string;
  fallback_channels: string[];
  persistent: boolean | null;
  notification_link: Record<string, unknown> | null;
  capability_reason: string;
  registration_status: string;
  fallback_required: boolean | null;
  disabled_by_user: boolean | null;
}

interface PlatformNotificationBrowserSubscriptionRoutingResult {
  browser_push_device_target: ResolvedNotificationDeviceTarget;
  eligible_device_count: number;
  selected_device_count: number;
  selected_browser_subscription_ids: string[];
}

interface PlatformNotificationSubscriptionBrowseFilters {
  query: string;
  field: PlatformNotificationSubscriptionBrowseField;
  namePrefix: string;
  status: string;
  permission: string;
  persistent: PlatformNotificationSubscriptionBooleanFilter;
  hasEndpoint: PlatformNotificationSubscriptionBooleanFilter;
  dateField: PlatformNotificationSubscriptionDateField;
  datePreset: PlatformNotificationSubscriptionDatePreset;
  dateStart: string;
  dateEnd: string;
  bucket: PlatformNotificationSubscriptionDateBucket;
  limit: number;
  scanLimit: number;
}

interface PlatformNotificationSubscriptionStats {
  total_records: number;
  matching_records: number;
  matching_records_exact: boolean;
  scanned_records: number;
  scan_limit: number;
  scan_truncated: boolean;
  unique_display_names: number;
  unique_browser_installations: number;
  unique_user_ids: number;
  unique_user_emails: number;
  status_counts: Record<string, number>;
  permission_counts: Record<string, number>;
  source_counts: Record<string, number>;
  persistent_counts: {
    persistent: number;
    non_persistent: number;
    unknown: number;
  };
  display_name_initial_counts: Record<string, number>;
  date_buckets: Record<string, number>;
}

interface PlatformNotificationSubscriptionBrowseResponse {
  browser_subscriptions: PlatformNotificationBrowserSubscriptionBrowseResult[];
  total_records: number;
  matching_records: number;
  matching_records_exact: boolean;
  count: number;
  limit: number;
  offset: number;
  next_offset: number | null;
  scanned_records: number;
  scan_limit: number;
  scan_truncated: boolean;
}

interface PlatformNotificationTemplateRecord {
  id: string;
  notification_key: string;
  name: string;
  description: string;
  status: PlatformNotificationTemplateStatus;
  locale: string;
  channels_json: string[];
  required_parameters_json: unknown[] | Record<string, unknown>;
  sample_parameters_json: Record<string, unknown>;
  subject_template: string;
  title_template: string;
  body_template: string;
  text_template: string;
  html_template: string;
  data_template_json: Record<string, unknown>;
  options_template_json: Record<string, unknown>;
  assets_json: unknown[] | Record<string, unknown>;
  stylesheets_json: unknown[] | Record<string, unknown>;
  metadata_json: Record<string, unknown>;
  date_created: string;
  date_updated: string | null;
}

interface OperationsState {
  activeView: ViewId;
  activeGateway: GatewayKind;
  authGatewayAccounts: Record<GatewayKind, AuthGatewayAccount[]>;
  mfeCatalog: RegistryModuleSummary[];
}

type StorageState = {
  activeView?: ViewId;
  activeGateway?: GatewayKind;
  authGatewayAccounts?: Partial<Record<GatewayKind, unknown[]>>;
  mfeCatalog?: unknown[];
};

const STORAGE_KEY = "internal-application-mfe-state-v1";
const TIMESTAMP_FORMAT = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});
const nowStamp = () => new Date().toISOString();
const formatStamp = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  return TIMESTAMP_FORMAT.format(date);
};

type NavItem = { id: ViewId; label: string; summary: string; icon: string };

const NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", summary: "System status", icon: "🏠" },
  { id: "system-status", label: "Systems", summary: "Monitored VM status", icon: "🖥️" },
  { id: "runtime-status", label: "Runtime", summary: "Canary status", icon: "📡" },
  { id: "billing", label: "Billing", summary: "Cloud spend", icon: "$" },
  { id: "auth-gateways", label: "Auth", summary: "Accounts CRUD", icon: "🔑" },
  { id: "mfe-management", label: "MFEs", summary: "Publish & promote versions", icon: "🧩" },
  { id: "organization", label: "Organization", summary: "Top-level config", icon: "▦" },
  { id: "deployments", label: "Apps", summary: "Deployments", icon: "🚀" },
  { id: "notifications", label: "Notifications", summary: "Delivery tests", icon: "🔔" },
  { id: "templates", label: "Templates", summary: "Notification content", icon: "🗂️" },
  { id: "sync-lab", label: "PWA Sync", summary: "Durable queue tests", icon: "↻" },
  { id: "operations-lab", label: "PWA Operations", summary: "Kafka-backed work tests", icon: "⚙" },
  { id: "realtime-lab", label: "PWA Realtime", summary: "Live connection tests", icon: "⇄" },
];

const ACCOUNT_STATUSES: AccountStatus[] = ["active", "pending", "disabled"];
const MODULE_CHANNELS: RegistryChannel[] = ["all", "preview", "prod"];
const PUBLISH_CHANNELS: PublishChannel[] = ["preview", "prod"];
const AUTH_APP_FILTERS: AuthAppFilter[] = ["all", "enabled", "disabled"];
const MFE_MODULE_PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;
const MFE_VERSION_PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;
const DEFAULT_MFE_MODULE_PAGE_SIZE = 25;
const DEFAULT_MFE_VERSION_PAGE_SIZE = 25;
const AUTH_APP_LIST_LIMIT = 500;
const MFE_MOBILE_BREAKPOINT_QUERY = "(max-width: 760px)";
const MFE_REGISTRY_STATE_KEY = "internal-application-mfe-registry-state-v1";
const AUTH_GATEWAY_STATE_KEY = "internal-application-mfe-auth-gateway-state-v1";
const VM_STATS_CONFIG_STATE_KEY = "internal-application-mfe-vm-stats-config-v4";
const RUNTIME_STATUS_CONFIG_STATE_KEY = "internal-application-mfe-runtime-status-config-v1";
const CLOUD_BILLING_CONFIG_STATE_KEY = "internal-application-mfe-cloud-billing-config-v1";
const PLATFORM_MANAGEMENT_CONFIG_STATE_KEY = "internal-application-mfe-platform-management-config-v1";
const USER_PREFERENCES_STATE_KEY = "internal-application-mfe-user-preferences-v1";
const CONTRACT_STORAGE_KEY_BY_STATE_KEY = new Map<string, string>([
  [STORAGE_KEY, "view-state/application"],
  [MFE_REGISTRY_STATE_KEY, "view-state/module-registry"],
  [AUTH_GATEWAY_STATE_KEY, "view-state/auth-gateway"],
  [VM_STATS_CONFIG_STATE_KEY, "view-state/vm-statistics"],
  [RUNTIME_STATUS_CONFIG_STATE_KEY, "view-state/runtime-status"],
  [CLOUD_BILLING_CONFIG_STATE_KEY, "view-state/cloud-billing"],
  [PLATFORM_MANAGEMENT_CONFIG_STATE_KEY, "view-state/platform-management"],
  [USER_PREFERENCES_STATE_KEY, "user-preferences/main"],
]);
const CONTRACT_ADMIN_CACHE_NAMESPACES = [
  "platform-management",
  "vm-statistics",
  "runtime-status",
  "cloud-billing",
  "notifications",
] as const;
const DEFAULT_AUTH_GATEWAY_BASE_URL = "https://login.suncoast.systems";
const DEFAULT_AUTH_APPS_PATH = "/api/auth/apps";
const DEFAULT_AUTH_APP_PATH = "/api/auth/apps/{slug}";
const DEFAULT_AUTH_UPSERT_PATH = "/v1/auth/apps/upsert";
const DEFAULT_AUTH_DELETE_OWNED_PATH = "/v1/auth/apps/delete-owned";
const DEFAULT_CLOUD_BILLING_BASE_URL = "/cloud-billing";
const DEFAULT_CLOUD_BILLING_SUMMARY_PATH = "/billing/summary";
const DEFAULT_CLOUD_BILLING_REQUEST_TIMEOUT_MS = 45_000;
const DEFAULT_CLOUD_BILLING_LOOKBACK_DAYS = 31;
const DEFAULT_VM_STATS_BASE_URL = "/vm-stats";
const DEFAULT_VM_STATS_SYSTEMS_PATH = "/stats/systems";
const DEFAULT_VM_STATS_SNAPSHOT_PATH = "/stats/snapshot";
const DEFAULT_VM_STATS_HASURA_ACTION_PATH = "/hasura/actions/stats";
const DEFAULT_VM_STATS_REQUEST_TIMEOUT_MS = 120_000;
const DEFAULT_VM_STATS_QUERY_SECTIONS = "quick,storage,processes,services,hardware,ports,sessions,logs";
const LEGACY_VM_STATS_ACTION_CANDIDATES = [
  "gravitee_vm_stats_api_hasura_actions_stats_post",
  "gravitee_vmstats_api_hasura_actions_stats_post",
  "gravitee_directus_vm_stats_api_hasura_actions_stats_post",
  "gravitee_directus_vm_stats_api_directus_vm_stats_hasura_actions_stats_post",
  "hasura_actions_stats",
  "stats",
];
const DEFAULT_VM_STATS_ACTION_CANDIDATES = [
  "gravitee_vm_stats_api_hasurafetchstats",
  "gravitee_vm_stats_api_getstats",
  "gravitee_vm_stats_api_getstatssnapshot",
  "gravitee_vm_stats_api_getstatsbysection",
  "gravitee_vm_stats_api_getstatssnapshotbysection",
  "gravitee_vm_stats_api_liststatscollectors",
  "gravitee_vm_stats_api_getservicelogs",
  "gravitee_vm_stats_api_healthz",
];
const DEFAULT_RUNTIME_STATUS_ACTION_CANDIDATES = [
  "gravitee_runtime_status_api_hasurafetchruntimestatus",
  "gravitee_runtime_status_api_runtime_status_post",
  "gravitee_runtime_status_api_hasura_actions_runtime_status_post",
  "runtime_status",
];
const DEFAULT_CLOUD_BILLING_ACTION_CANDIDATES = [
  "gravitee_cloud_billing_api_hasurafetchcloudbilling",
  "gravitee_cloud_billing_api_getbillingsummary",
  "gravitee_cloud_billing_api_listbillingservices",
];
const RUNTIME_STATUS_GRAPHQL_MUTATION_FIELD = "runtimeStatusAction";
const CLOUD_BILLING_GRAPHQL_MUTATION_FIELD = "cloudBillingAction";
const PLATFORM_MANAGEMENT_GRAPHQL_MUTATION_FIELD = "platformManagementAction";
const VM_STATS_GRAPHQL_FIELD_NOT_FOUND_PATTERN =
  /field '([^']+)' not found in type:\s*'mutation_root'/i;
const VM_STATS_ACTION_DISCOVERY_COOLDOWN_MS = 60_000;
const VM_STATS_GRAPHQL_IDENTIFIER_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
const VM_STATS_DEFAULT_STATUSES = new Set(["healthy", "warning", "critical"]);
const VM_STATS_HEALTH_WARNING_PERCENT = 80;
const VM_STATS_HEALTH_CRITICAL_PERCENT = 90;
const VM_STATS_MAX_PORT_LISTENERS = 128;
const VM_STATS_HARDWARE_REQUEST_ATTEMPTS = 3;
const VM_STATS_HARDWARE_RETRY_DELAY_MS = 650;
const VM_STATS_GRAPHQL_MUTATION_FIELD = "vmStatsAction";
const VM_STATS_LOGS_SECTION = "logs";
const SYSTEM_STATUS_SUMMARY_SECTIONS = "quick,storage";
const SYSTEM_STATUS_INITIAL_DETAIL_SECTIONS = ["quick", "storage", "sessions"];
const SYSTEM_STATUS_SUMMARY_REFRESH_MS = 30_000;
const SYSTEM_STATUS_HARDWARE_DIALOG_BODY_SELECTOR = ".system-status__hardware-dialog-body";
const SHELL_GRAPHQL_ENDPOINT_FALLBACK = "/graphql";
const PLATFORM_APP_LIST_LIMIT = 500;
const PLATFORM_OPERATION_LIST_LIMIT = 80;
const PLATFORM_ORGANIZATION_STATUSES = ["active", "inactive", "archived"];
const PLATFORM_REALMS: PlatformRealm[] = ["internal", "external"];
const PLATFORM_CLOUD_PROVIDERS = ["cloudflare"];
const PLATFORM_APP_STATUSES: PlatformAppStatus[] = ["draft", "active", "suspended", "archived"];
const PLATFORM_DEPLOYMENT_STATUSES: PlatformDeploymentStatus[] = [
  "not_deployed",
  "queued",
  "deploying",
  "deployed",
  "failed",
  "destroying",
  "destroyed",
];
const PLATFORM_DEPLOYMENT_STRATEGIES: PlatformDeploymentStrategy[] = ["terraform_cloud", "local_terraform"];
const PLATFORM_OPERATION_TYPES: PlatformOperationType[] = ["create", "update", "redeploy", "delete", "destroy"];
const PLATFORM_OPERATION_STATUSES: PlatformOperationStatus[] = ["queued", "running", "succeeded", "failed", "canceled"];
const DEFAULT_PLATFORM_DOMAIN = "suncoast.systems";
const DEFAULT_PLATFORM_GRAPHQL_ENDPOINT = SHELL_GRAPHQL_ENDPOINT_FALLBACK;
const DEFAULT_PLATFORM_TEMPLATE_REPO = "";
const DEFAULT_PLATFORM_TEMPLATE_REF = "prod";
const DEFAULT_PLATFORM_PRODUCTION_HOSTNAME_PATTERN = "{app}.{domain}";
const DEFAULT_PLATFORM_PREVIEW_HOSTNAME_PATTERN = "{app}-preview.{domain}";
const PLATFORM_DIRECTUS_ACTIONS = {
  readOrganizations: "gravitee_directus_api_readitemsplatformorganizations",
  createOrganization: "gravitee_directus_api_createitemsplatformorganizations",
  updateOrganization: "gravitee_directus_api_updatesingleitemsplatformorganizations",
  readApps: "gravitee_directus_api_readitemsplatformapps",
  createApp: "gravitee_directus_api_createitemsplatformapps",
  updateApp: "gravitee_directus_api_updatesingleitemsplatformapps",
  deleteApp: "gravitee_directus_api_deletesingleitemsplatformapps",
  readOperations: "gravitee_directus_api_readitemsplatformappoperations",
  createOperation: "gravitee_directus_api_createitemsplatformappoperations",
  readOperationSteps: "gravitee_directus_api_readitemsplatformappoperationsteps",
  readBrowserSubscriptions: "gravitee_directus_api_readitemsplatformnotificationbrowsersubscriptions",
  readNotificationTemplates: "gravitee_directus_api_readitemsplatformnotificationtemplates",
  createNotificationTemplate: "gravitee_directus_api_createitemsplatformnotificationtemplates",
  updateNotificationTemplate: "gravitee_directus_api_updatesingleitemsplatformnotificationtemplates",
  deleteNotificationTemplate: "gravitee_directus_api_deletesingleitemsplatformnotificationtemplates",
  readNotificationTemplateAssets: "gravitee_directus_api_readitemsplatformnotificationtemplateassets",
  createNotificationTemplateAsset: "gravitee_directus_api_createitemsplatformnotificationtemplateassets",
  updateNotificationTemplateAsset: "gravitee_directus_api_updatesingleitemsplatformnotificationtemplateassets",
  deleteNotificationTemplateAsset: "gravitee_directus_api_deletesingleitemsplatformnotificationtemplateassets",
} as const;
const PLATFORM_DEPLOY_ACTIONS = {
  loadSecrets: "gravitee_platform_deploy_api_getplatformdeploysecrets",
  saveSecrets: "gravitee_platform_deploy_api_saveplatformdeploysecrets",
  cancelOperation: "gravitee_platform_deploy_api_canceloperation",
} as const;
const PLATFORM_NOTIFICATION_ACTIONS = {
  searchBrowserSubscriptions: "gravitee_platform_notification_api_searchbrowsersubscriptions",
  browseBrowserSubscriptions: "gravitee_platform_notification_api_browsebrowsersubscriptions",
  getBrowserSubscriptionStats: "gravitee_platform_notification_api_getbrowsersubscriptionstats",
  setPreferredBrowserSubscription: "gravitee_platform_notification_api_setpreferredbrowsersubscription",
  setBrowserSubscriptionRouting: "gravitee_platform_notification_api_setbrowsersubscriptionrouting",
} as const;
const PLATFORM_NOTIFICATION_BROWSER_TEST_TEMPLATE_KEY = "platform.notification.test.browser-push";
const PLATFORM_NOTIFICATION_EMAIL_TEST_TEMPLATE_KEY = "platform.notification.test.email";
const PLATFORM_NOTIFICATION_PRESENTATION_PRESETS: Record<PlatformNotificationPresentationPreset, Record<string, unknown>> = {
  basic: {},
  click_url: {
    url: "/?view=notifications&notification_test=click_url",
  },
  multiple_actions: {
    url: "/?view=notifications&notification_test=multiple_actions",
    actions: [
      { id: "notifications", label: "Notifications", url: "/?view=notifications" },
      { id: "preferences", label: "Preferences", url: "/?view=preferences" },
      { id: "home", label: "Home", url: "/" },
    ],
  },
  image: {
    url: "/?view=notifications&notification_test=image",
    image_url: "/api/cms/icon?kind=icon-512",
    image_alt: "Suncoast application icon",
  },
  success: {
    tone: "success",
    url: "/?view=notifications&notification_test=success",
  },
  warning: {
    tone: "warning",
    url: "/?view=notifications&notification_test=warning",
  },
  error: {
    tone: "error",
    url: "/?view=notifications&notification_test=error",
  },
  full: {
    url: "/?view=notifications&notification_test=full",
    image_url: "/api/cms/icon?kind=icon-512",
    image_alt: "Suncoast application icon",
    actions: [
      {
        id: "notifications",
        label: "Notifications",
        url: "/?view=notifications",
        icon_url: "/api/cms/icon?kind=icon-32",
      },
      {
        id: "preferences",
        label: "Preferences",
        url: "/?view=preferences",
        icon_url: "/api/cms/icon?kind=icon-32",
      },
      { id: "home", label: "Home", url: "/" },
    ],
  },
};
const PLATFORM_NOTIFICATION_TEST_PROVIDERS: PlatformNotificationTestProvider[] = [
  {
    key: "web-push:browser_push",
    label: "Browser Web Push",
    channel: "browser_push",
    eventKey: "platform.notification.test.browser_push",
    notificationKey: PLATFORM_NOTIFICATION_BROWSER_TEST_TEMPLATE_KEY,
    purpose: "browser_notification_delivery_test",
    targetTypes: ["current_browser", "browser_subscription", "user"],
  },
  {
    key: "smtp:default",
    label: "SMTP Email",
    channel: "email",
    eventKey: "platform.notification.test.email",
    notificationKey: PLATFORM_NOTIFICATION_EMAIL_TEST_TEMPLATE_KEY,
    purpose: "email_notification_delivery_test",
    targetTypes: ["email"],
  },
];
const DEFAULT_PLATFORM_NOTIFICATION_TEST_PROVIDER_KEY: PlatformNotificationTestProviderKey = "web-push:browser_push";
const PLATFORM_NOTIFICATION_PREFERENCE_PROVIDERS: PlatformNotificationPreferenceProvider[] = [
  {
    key: "web-push:browser_push",
    label: "Browser Web Push",
    channel: "browser_push",
    summary: "Delivered through the browser push provider.",
  },
  {
    key: "smtp:default",
    label: "SMTP Email",
    channel: "email",
    summary: "Delivered through the configured SMTP provider.",
  },
  {
    key: "sms:default",
    label: "SMS",
    channel: "sms",
    summary: "Delivered through the configured SMS provider.",
  },
];
const DEFAULT_USER_PREFERENCES: UserPreferences = {
  notifications: {
    primaryProviderKey: "web-push:browser_push",
    fallbackProviderKey: "smtp:default",
    browserPushDeviceTarget: "",
  },
  sorting: {
    searchResultsDateOrder: "newest_first",
  },
  updatedAt: "",
};
const DEFAULT_VM_STATS_CONFIG: VmStatsServiceConfig = {
  baseUrl: DEFAULT_VM_STATS_BASE_URL,
  systemsPath: DEFAULT_VM_STATS_SYSTEMS_PATH,
  snapshotPath: DEFAULT_VM_STATS_SNAPSHOT_PATH,
  actionPath: DEFAULT_VM_STATS_HASURA_ACTION_PATH,
  graphqlEndpoint: SHELL_GRAPHQL_ENDPOINT_FALLBACK,
  hasuraActionName: "",
  hasuraActionCandidates: [...DEFAULT_VM_STATS_ACTION_CANDIDATES],
  requestTimeoutMs: DEFAULT_VM_STATS_REQUEST_TIMEOUT_MS,
  sections: DEFAULT_VM_STATS_QUERY_SECTIONS,
  useGraphql: true,
};

const DEFAULT_RUNTIME_STATUS_CONFIG: RuntimeStatusServiceConfig = {
  hasuraActionName: "",
  hasuraActionCandidates: [...DEFAULT_RUNTIME_STATUS_ACTION_CANDIDATES],
  requestTimeoutMs: 45_000,
};

const DEFAULT_CLOUD_BILLING_CONFIG: CloudBillingServiceConfig = {
  baseUrl: DEFAULT_CLOUD_BILLING_BASE_URL,
  summaryPath: DEFAULT_CLOUD_BILLING_SUMMARY_PATH,
  graphqlEndpoint: SHELL_GRAPHQL_ENDPOINT_FALLBACK,
  hasuraActionName: "",
  hasuraActionCandidates: [...DEFAULT_CLOUD_BILLING_ACTION_CANDIDATES],
  services: [],
  currency: "USD",
  lookbackDays: DEFAULT_CLOUD_BILLING_LOOKBACK_DAYS,
  requestTimeoutMs: DEFAULT_CLOUD_BILLING_REQUEST_TIMEOUT_MS,
  allowLocalFallback: true,
};

const DEFAULT_PLATFORM_MANAGEMENT_CONFIG: PlatformManagementConfig = {
  graphqlEndpoint: DEFAULT_PLATFORM_GRAPHQL_ENDPOINT,
  defaultDomain: DEFAULT_PLATFORM_DOMAIN,
  defaultCloudProvider: "cloudflare",
  defaultDeploymentStrategy: "terraform_cloud",
  defaultTemplateSourceRepo: DEFAULT_PLATFORM_TEMPLATE_REPO,
  defaultTemplateRef: DEFAULT_PLATFORM_TEMPLATE_REF,
  productionHostnamePattern: DEFAULT_PLATFORM_PRODUCTION_HOSTNAME_PATTERN,
  previewHostnamePattern: DEFAULT_PLATFORM_PREVIEW_HOSTNAME_PATTERN,
  requestTimeoutMs: 120_000,
  notificationBrowserSubscriptionSearchActionName: PLATFORM_NOTIFICATION_ACTIONS.searchBrowserSubscriptions,
  notificationBrowserSubscriptionBrowseActionName: PLATFORM_NOTIFICATION_ACTIONS.browseBrowserSubscriptions,
  notificationBrowserSubscriptionStatsActionName: PLATFORM_NOTIFICATION_ACTIONS.getBrowserSubscriptionStats,
  notificationFallbackChannels: [],
};

let discoveredVmStatsHasuraActionName: string | null = null;
let discoveredRuntimeStatusHasuraActionName: string | null = null;
let discoveredCloudBillingHasuraActionName: string | null = null;
let runtimeStatusActionDiscoveryAttemptMs = 0;
let vmStatsActionDiscoveryAttemptMs = 0;
let cloudBillingActionDiscoveryAttemptMs = 0;
let vmStatsGraphqlActionUnavailable = false;

const ORACLE_CLOUD_DIRECTUS_VM: VmSystemProfile = {
  id: "oracle-db",
  name: "Oracle Cloud VM - Directus DB",
  hostname: "directus-oracle-prod.internal",
  provider: "Oracle Cloud Infrastructure",
  region: "US West (Phoenix)",
  role: "Primary Directus database node",
  environment: "Production",
  cpuCores: 16,
  memoryGb: 64,
  diskGb: 1000,
  critical: true,
  notes: "Houses all Directus production databases and transaction log backups.",
};

const ORACLE_CLOUD_SERVICES: VmSystemService[] = [
  {
    id: "postgresql",
    name: "postgresql",
    status: "running",
    command: "/usr/lib/postgresql/15/bin/postgres -D /var/lib/postgresql/15/main",
    pid: 2134,
    description: "Primary Directus database and WAL archiving pipeline.",
  },
  {
    id: "directus-api",
    name: "directus-api",
    status: "running",
    command: "/usr/bin/node /opt/directus/packages/directus/server.js",
    pid: 3320,
    description: "Directus API worker and extension runtime.",
  },
  {
    id: "cron",
    name: "cron",
    status: "running",
    command: "/usr/sbin/cron",
    pid: 1203,
    description: "Nightly backup jobs and maintenance windows.",
  },
  {
    id: "nginx",
    name: "nginx",
    status: "running",
    command: "/usr/sbin/nginx -g daemon off;",
    pid: 944,
    description: "Reverse proxy and API traffic ingress.",
  },
  {
    id: "ssh",
    name: "ssh",
    status: "running",
    command: "/usr/sbin/sshd -D",
    pid: 803,
    description: "Remote SSH control plane.",
  },
];

const ORACLE_CLOUD_LISTENING_PORTS: VmListeningPort[] = [
  {
    protocol: "tcp",
    localAddress: "0.0.0.0",
    port: 5432,
    serviceId: "postgresql",
    processName: "postgres",
    pid: 2134,
    description: "Postgres service and app SQL connections.",
  },
  {
    protocol: "tcp",
    localAddress: "::",
    port: 5432,
    serviceId: "postgresql",
    processName: "postgres",
    pid: 2134,
    description: "Postgres IPv6 listener.",
  },
  {
    protocol: "tcp",
    localAddress: "0.0.0.0",
    port: 8055,
    serviceId: "directus-api",
    processName: "node",
    pid: 3320,
    description: "Directus public API and admin surface.",
  },
  {
    protocol: "tcp",
    localAddress: "0.0.0.0",
    port: 443,
    serviceId: "nginx",
    processName: "nginx",
    pid: 944,
    description: "TLS ingress for Directus and metrics.",
  },
  {
    protocol: "tcp",
    localAddress: "127.0.0.1",
    port: 22,
    serviceId: "ssh",
    processName: "sshd",
    pid: 803,
    description: "SSH control access for operators.",
  },
];

const ORACLE_CLOUD_HARDWARE_INFO: VmHardwareInfo = {
  generated_at_unix: Math.floor(Date.now() / 1000),
  include_raw: false,
  cpu: {
    logical_cpu_count: 16,
    sockets_detected: 1,
    cores_detected: 8,
    vendor_id: "GenuineIntel",
    model_name: "Oracle Cloud VM virtual CPU",
    cpu_mhz: 2600,
    flags_count: 96,
  },
  platform: {
    dmi: {
      sys_vendor: "Oracle",
      product_name: "Oracle Cloud Infrastructure VM",
      product_version: "production",
      bios_version: "UEFI",
    },
    kernel: "Linux oracle-db 6.x",
    virtualization: "kvm",
  },
  pci: {
    count: 8,
    devices: [],
    sysfs_devices: [],
  },
  usb: {
    available: false,
    raw: "",
  },
  block_devices: {
    blockdevices: [
      {
        name: "sda",
        type: "disk",
        size: 1_073_741_824_000,
        model: "OCI Block Volume",
      },
    ],
  },
  network_interfaces: [
    {
      name: "ens3",
      operstate: "up",
      speed_mbps: "10000",
      driver: "virtio_net",
    },
  ],
  command_status: {},
};

const ORACLE_CLOUD_SERVICE_LOGS: Record<string, VmServiceLogLine[]> = {
  "postgresql": [
    { timestamp: `${nowStamp()}`, severity: "info", message: "CHECKPOINT: restartpoint complete, wrote 143 WAL segments." },
    { timestamp: `${nowStamp()}`, severity: "warn", message: "Autovacuum lag detected on large table; scheduling follow-up scan." },
    { timestamp: `${nowStamp()}`, severity: "info", message: "Connections active: 64, max_connections: 200." },
    { timestamp: `${nowStamp()}`, severity: "info", message: "WAL segment archived to object store successfully." },
  ],
  "directus-api": [
    { timestamp: `${nowStamp()}`, severity: "info", message: "Cache warmed; worker pool at 72% utilization." },
    { timestamp: `${nowStamp()}`, severity: "info", message: "Schema refresh completed without conflicts." },
    { timestamp: `${nowStamp()}`, severity: "warn", message: "Queue drain took longer than expected on startup." },
    { timestamp: `${nowStamp()}`, severity: "info", message: "Health endpoint returned 200 OK." },
  ],
  "cron": [
    { timestamp: `${nowStamp()}`, severity: "info", message: "Nightly backup script completed in 4m 12s." },
    { timestamp: `${nowStamp()}`, severity: "info", message: "Logrotate completed and compressed old logs." },
    { timestamp: `${nowStamp()}`, severity: "warn", message: "Filesystem backup rotation window exceeded threshold." },
  ],
  "nginx": [
    { timestamp: `${nowStamp()}`, severity: "info", message: "TLS certificate auto-renewal check passed." },
    { timestamp: `${nowStamp()}`, severity: "info", message: "Request rate: 18.4 req/s, 99p latency 95ms." },
  ],
  "ssh": [
    { timestamp: `${nowStamp()}`, severity: "info", message: "SSH daemon accepted privileged connection from bastion." },
  ],
};

const SYSTEM_STATUS_BASELINE_STATS: Record<string, Omit<VmSystemStats, "systemId" | "collectedAt">> = {
  [ORACLE_CLOUD_DIRECTUS_VM.id]: {
    status: "healthy",
    cpuPercent: 42,
    loadAverage: 1.9,
    memoryPercent: 61,
    diskPercent: 71,
    storageUsedGb: 710,
    storageTotalGb: 1000,
    storageUsedPercent: 71,
    storageInodePercent: 61,
    swapPercent: 4,
    networkInMbps: 18,
    networkOutMbps: 10,
    dbSessions: 34,
    sshSessions: 4,
    processCount: 214,
    storageMounts: [],
    storageInventory: [],
    hardware: ORACLE_CLOUD_HARDWARE_INFO,
    services: ORACLE_CLOUD_SERVICES,
    listeningPorts: ORACLE_CLOUD_LISTENING_PORTS,
    logFiles: [],
    logFileContents: {},
    serviceLogs: ORACLE_CLOUD_SERVICE_LOGS,
    uptimeHours: 2_136,
  },
};

function isLocalVmStatsDevHost(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "::1"
  );
}

function isLocalVmStatsFallbackEnabled(): boolean {
  if (!isLocalVmStatsDevHost()) {
    return false;
  }

  const baseUrl = sanitizeConfiguredBaseUrl(vmStatsConfig.baseUrl) || DEFAULT_VM_STATS_BASE_URL;
  return baseUrl.startsWith("/") || baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1") || baseUrl.includes("::1");
}

function getHttpStatusFromError(error: unknown): number | null {
  const candidate = asStringRecord(error);
  if (!candidate) {
    return null;
  }
  const rawStatus = candidate.status;
  if (typeof rawStatus === "number" && Number.isFinite(rawStatus)) {
    return rawStatus;
  }
  return null;
}

function shouldUseLocalVmStatsFallback(error: unknown): boolean {
  if (!isLocalVmStatsFallbackEnabled()) {
    return false;
  }

  const status = getHttpStatusFromError(error);
  if (status === null) {
    return true;
  }

  return status >= 400 && status < 600;
}

function getLocalVmStatsFallbackSystems(): VmSystemProfile[] {
  return [ORACLE_CLOUD_DIRECTUS_VM];
}

function getLocalVmStatsFallbackSnapshot(systemId: string): VmSystemStats {
  const snapshot = SYSTEM_STATUS_BASELINE_STATS[systemId] ??
    SYSTEM_STATUS_BASELINE_STATS[ORACLE_CLOUD_DIRECTUS_VM.id] ??
    {
      status: "healthy" as VmHealthState,
      cpuPercent: 35,
      loadAverage: 1.2,
      memoryPercent: 58,
      swapPercent: 7,
      diskPercent: 60,
      networkInMbps: 18,
      networkOutMbps: 9,
      storageUsedGb: 710,
      storageTotalGb: 1000,
      storageUsedPercent: 71,
      storageInodePercent: 61,
      dbSessions: 32,
      sshSessions: 3,
      processCount: 214,
      storageMounts: [],
      storageInventory: [],
      hardware: ORACLE_CLOUD_HARDWARE_INFO,
      services: [],
      listeningPorts: [],
      logFiles: [],
      logFileContents: {},
      serviceLogs: {},
      uptimeHours: 2_136,
    };

  const timestamp = nowStamp();
  return {
    systemId,
    collectedAt: timestamp,
    status: snapshot.status,
    cpuPercent: snapshot.cpuPercent,
    loadAverage: snapshot.loadAverage,
    memoryPercent: snapshot.memoryPercent,
    swapPercent: snapshot.swapPercent,
    diskPercent: snapshot.diskPercent,
    networkInMbps: snapshot.networkInMbps,
    networkOutMbps: snapshot.networkOutMbps,
    storageUsedGb: snapshot.storageUsedGb,
    storageTotalGb: snapshot.storageTotalGb,
    storageUsedPercent: snapshot.storageUsedPercent,
    storageInodePercent: snapshot.storageInodePercent,
    dbSessions: snapshot.dbSessions,
    sshSessions: snapshot.sshSessions,
    processCount: snapshot.processCount,
    storageMounts: snapshot.storageMounts.map((entry) => ({ ...entry })),
    storageInventory: [],
    hardware: snapshot.hardware ? { ...snapshot.hardware } : null,
    services: snapshot.services.map((service) => ({ ...service })),
    listeningPorts: snapshot.listeningPorts.map((entry) => ({ ...entry })),
    logFiles: snapshot.logFiles?.map((entry) => ({ ...entry })) ?? [],
    logFileContents: {},
    serviceLogs: Object.fromEntries(
      Object.entries(snapshot.serviceLogs).map(([serviceId, entries]) => [
        serviceId,
        entries.map((entry) => ({
          ...entry,
          timestamp,
        })),
      ]),
    ),
    uptimeHours: snapshot.uptimeHours,
  };
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function firstNonEmptyValue(values: unknown[]): string {
  for (const value of values) {
    const normalized = asString(value).trim();
    if (normalized) {
      return normalized;
    }
  }
  return "";
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asBooleanValue(value: unknown): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }
  const raw = asString(value).trim().toLowerCase();
  if (!raw) {
    return null;
  }
  if (raw === "true" || raw === "1" || raw === "yes" || raw === "on") {
    return true;
  }
  if (raw === "false" || raw === "0" || raw === "no" || raw === "off") {
    return false;
  }
  return null;
}

function asNumberValue(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  const normalized = asString(value).trim();
  if (!normalized) {
    return fallback;
  }
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asPositiveIntegerValue(value: unknown, fallback: number): number {
  const parsed = asNumberValue(value);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  const rounded = Math.floor(parsed);
  if (rounded < 1) {
    return fallback;
  }
  return rounded;
}

function normalizePageSize(value: unknown, options: readonly number[], fallback: number): number {
  const parsed = asPositiveIntegerValue(value, fallback);
  return options.includes(parsed) ? parsed : fallback;
}

function normalizeOffsetValue(value: unknown): number {
  const parsed = asNumberValue(value, 0);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return Math.floor(parsed);
}

function maxOffsetForTotal(total: number, pageSize: number): number {
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(pageSize) || pageSize <= 0) {
    return 0;
  }
  return Math.floor((Math.max(0, total - 1)) / pageSize) * pageSize;
}

function formatPaginationRange(offset: number, count: number, total: number, itemLabel: string): string {
  if (!Number.isFinite(total) || total <= 0 || count <= 0) {
    return `No ${itemLabel}`;
  }
  const start = Math.max(1, offset + 1);
  const end = Math.min(total, offset + count);
  return `Showing ${start}-${end} of ${total} ${itemLabel}`;
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .flatMap((entry) => (typeof entry === "string" ? entry.split(",") : []))
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
  }

  return [];
}

function dedupePreserveOrder(values: string[]): string[] {
  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const value of values) {
    if (seen.has(value)) {
      continue;
    }
    seen.add(value);
    deduped.push(value);
  }
  return deduped;
}

function hasSameStringList(left: string[], right: string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  for (let i = 0; i < left.length; i += 1) {
    if (left[i] !== right[i]) {
      return false;
    }
  }
  return true;
}

function normalizeGraphQLActionName(value: unknown, fallback: string = ""): string {
  const normalized = asString(value, fallback).trim();
  if (!normalized) {
    return fallback;
  }
  if (!VM_STATS_GRAPHQL_IDENTIFIER_PATTERN.test(normalized)) {
    return fallback;
  }
  return normalized;
}

function normalizeVmStatsSections(rawSections: unknown, fallback: string): string {
  const sections = dedupePreserveOrder(asStringList(rawSections));
  if (sections.length > 0) {
    return sections.join(",");
  }
  return fallback;
}

function hasVmStatsSection(rawSections: string, section: string): boolean {
  return asStringList(rawSections)
    .map((entry) => entry.toLowerCase())
    .includes(section.toLowerCase());
}

function stripVmStatsSection(rawSections: string, section: string): string {
  const filtered = asStringList(rawSections)
    .map((entry) => entry.trim())
    .filter((entry) => entry.toLowerCase() !== section.toLowerCase());
  return dedupePreserveOrder(filtered).join(",");
}

function splitVmStatsSections(rawSections: string): string[] {
  return dedupePreserveOrder(
    asStringList(rawSections)
      .map((entry) => entry.trim())
      .filter(Boolean),
  );
}

function parseVmStatsConfigFromSource(source: unknown, defaults: VmStatsServiceConfig): VmStatsServiceConfig {
  const parsed = asRecord(source) ?? {};
  const normalizedCandidates = asStringList(parsed.hasuraActionCandidates).map(
    (candidate) => normalizeGraphQLActionName(candidate, candidate),
  );
  const hasOnlyLegacyCandidates = normalizedCandidates.length > 0
    && normalizedCandidates.every((candidate) => LEGACY_VM_STATS_ACTION_CANDIDATES.includes(candidate));
  const normalizedSource: Record<string, unknown> = {
    ...parsed,
    baseUrl: asString(parsed.baseUrl, asString(parsed.base_url, defaults.baseUrl)),
    systemsPath: asString(parsed.systemsPath, asString(parsed.systems_path, defaults.systemsPath)),
    snapshotPath: asString(parsed.snapshotPath, asString(parsed.snapshot_path, defaults.snapshotPath)),
    actionPath: asString(parsed.actionPath, asString(parsed.action_path, defaults.actionPath)),
    graphqlEndpoint: asString(parsed.graphqlEndpoint, asString(parsed.graphql_endpoint, defaults.graphqlEndpoint)),
    hasuraActionName: asString(parsed.hasuraActionName, asString(parsed.hasura_action_name)),
    hasuraActionCandidates: hasOnlyLegacyCandidates ? undefined : parsed.hasuraActionCandidates,
    requestTimeoutMs: parsed.requestTimeoutMs ?? parsed.request_timeout_ms,
    sections: asString(parsed.sections, defaults.sections),
    useGraphql: parsed.useGraphql ?? parsed.use_graphql,
  };
  const configuredBaseUrl = sanitizeConfiguredBaseUrl(asString(normalizedSource.baseUrl, defaults.baseUrl));
  const systemsPath = normalizeBasePath(asString(normalizedSource.systemsPath, defaults.systemsPath), defaults.systemsPath);
  const snapshotPath = normalizeBasePath(asString(normalizedSource.snapshotPath, defaults.snapshotPath), defaults.snapshotPath);
  const actionPath = normalizeBasePath(asString(normalizedSource.actionPath, defaults.actionPath), defaults.actionPath);
  const rawCandidates = asStringList(normalizedSource.hasuraActionCandidates);
  const hasuraActionCandidates = dedupePreserveOrder(rawCandidates.length > 0
    ? [
      ...rawCandidates.map((candidate) => normalizeGraphQLActionName(candidate, candidate)),
      ...defaults.hasuraActionCandidates,
    ]
    : [...defaults.hasuraActionCandidates]);

  return {
    baseUrl: configuredBaseUrl || defaults.baseUrl,
    systemsPath,
    snapshotPath,
    actionPath,
    graphqlEndpoint: asString(normalizedSource.graphqlEndpoint, defaults.graphqlEndpoint),
    hasuraActionName: hasOnlyLegacyCandidates
      ? defaults.hasuraActionName
      : normalizeGraphQLActionName(normalizedSource.hasuraActionName, defaults.hasuraActionName),
    hasuraActionCandidates: hasuraActionCandidates.length > 0 ? hasuraActionCandidates : [...defaults.hasuraActionCandidates],
    requestTimeoutMs: Math.max(
      DEFAULT_VM_STATS_REQUEST_TIMEOUT_MS,
      asPositiveIntegerValue(normalizedSource.requestTimeoutMs, defaults.requestTimeoutMs),
    ),
    sections: normalizeVmStatsSections(normalizedSource.sections, defaults.sections),
    useGraphql: (() => {
      const configured = asBooleanValue(normalizedSource.useGraphql);
      return configured === null ? defaults.useGraphql : configured;
    })(),
  };
}

function parseVmStatsManagerState(raw: string | null): VmStatsServiceConfig | null {
  if (!raw) {
    return null;
  }
  try {
    return parseVmStatsConfigFromSource(JSON.parse(raw), DEFAULT_VM_STATS_CONFIG);
  } catch {
    return null;
  }
}

function parseRuntimeStatusConfigFromSource(source: unknown, defaults: RuntimeStatusServiceConfig): RuntimeStatusServiceConfig {
  const parsed = asRecord(source) ?? {};
  const rawCandidates = asStringList(parsed.hasuraActionCandidates ?? parsed.hasura_action_candidates);
  const hasuraActionCandidates = dedupePreserveOrder(rawCandidates.length > 0
    ? [
      ...rawCandidates.map((candidate) => normalizeGraphQLActionName(candidate, candidate)),
      ...defaults.hasuraActionCandidates,
    ]
    : [...defaults.hasuraActionCandidates]);

  return {
    hasuraActionName: normalizeGraphQLActionName(
      asString(parsed.hasuraActionName, asString(parsed.hasura_action_name)),
      defaults.hasuraActionName,
    ),
    hasuraActionCandidates: hasuraActionCandidates.length > 0
      ? hasuraActionCandidates
      : [...defaults.hasuraActionCandidates],
    requestTimeoutMs: Math.max(
      1_000,
      Math.min(120_000, asPositiveIntegerValue(parsed.requestTimeoutMs ?? parsed.request_timeout_ms, defaults.requestTimeoutMs)),
    ),
  };
}

function parseRuntimeStatusManagerState(raw: string | null): RuntimeStatusServiceConfig | null {
  if (!raw) {
    return null;
  }
  try {
    return parseRuntimeStatusConfigFromSource(JSON.parse(raw), DEFAULT_RUNTIME_STATUS_CONFIG);
  } catch {
    return null;
  }
}

function normalizeCloudBillingProvider(value: unknown): CloudBillingProvider {
  const normalized = asString(value).toLowerCase();
  if (normalized === "aws" || normalized === "azure" || normalized === "gcp" || normalized === "oci") {
    return normalized;
  }
  if (normalized === "generic" || normalized === "manual" || normalized === "static" || normalized === "fixed") {
    return "generic";
  }
  return "other";
}

function normalizeCloudBillingStatus(value: unknown, forecastCost: number, budgetMonthly: number): CloudBillingStatus {
  const normalized = asString(value).toLowerCase();
  if (
    normalized === "healthy" ||
    normalized === "watch" ||
    normalized === "over-budget" ||
    normalized === "unknown"
  ) {
    return normalized;
  }
  if (budgetMonthly <= 0) {
    return "unknown";
  }
  if (forecastCost > budgetMonthly) {
    return "over-budget";
  }
  if (forecastCost >= budgetMonthly * 0.85) {
    return "watch";
  }
  return "healthy";
}

function normalizeCloudBillingCurrency(value: unknown, fallback: string): string {
  const normalized = asString(value, fallback).trim().toUpperCase();
  return /^[A-Z]{3}$/.test(normalized) ? normalized : fallback;
}

function normalizeCloudBillingServices(value: unknown): string[] {
  return dedupePreserveOrder(
    asStringList(value)
      .map((entry) => entry.trim())
      .filter(Boolean),
  );
}

function parseCloudBillingConfigFromSource(
  source: unknown,
  defaults: CloudBillingServiceConfig,
): CloudBillingServiceConfig {
  const parsed = asRecord(source) ?? {};
  const baseUrl = sanitizeConfiguredBaseUrl(asString(parsed.baseUrl, asString(parsed.base_url, defaults.baseUrl)));
  const summaryPath = normalizeBasePath(
    asString(parsed.summaryPath, asString(parsed.summary_path, defaults.summaryPath)),
    defaults.summaryPath,
  );
  const rawCandidates = asStringList(parsed.hasuraActionCandidates ?? parsed.hasura_action_candidates);
  const hasuraActionCandidates = dedupePreserveOrder(rawCandidates.length > 0
    ? [
      ...rawCandidates.map((candidate) => normalizeGraphQLActionName(candidate, candidate)),
      ...defaults.hasuraActionCandidates,
    ]
    : [...defaults.hasuraActionCandidates]);
  const rawServices =
    parsed.services ??
    parsed.serviceIds ??
    parsed.service_ids ??
    parsed.trackedServices ??
    parsed.tracked_services ??
    defaults.services;
  const allowLocalFallback = asBooleanValue(parsed.allowLocalFallback ?? parsed.allow_local_fallback);

  return {
    baseUrl: baseUrl || defaults.baseUrl,
    summaryPath,
    graphqlEndpoint: asString(parsed.graphqlEndpoint, asString(parsed.graphql_endpoint, defaults.graphqlEndpoint)),
    hasuraActionName: normalizeGraphQLActionName(
      asString(parsed.hasuraActionName, asString(parsed.hasura_action_name)),
      defaults.hasuraActionName,
    ),
    hasuraActionCandidates: hasuraActionCandidates.length > 0
      ? hasuraActionCandidates
      : [...defaults.hasuraActionCandidates],
    services: normalizeCloudBillingServices(rawServices),
    currency: normalizeCloudBillingCurrency(parsed.currency, defaults.currency),
    lookbackDays: Math.max(
      1,
      Math.min(366, asPositiveIntegerValue(parsed.lookbackDays ?? parsed.lookback_days, defaults.lookbackDays)),
    ),
    requestTimeoutMs: Math.max(
      1_000,
      Math.min(120_000, asPositiveIntegerValue(parsed.requestTimeoutMs ?? parsed.request_timeout_ms, defaults.requestTimeoutMs)),
    ),
    allowLocalFallback: allowLocalFallback === null ? defaults.allowLocalFallback : allowLocalFallback,
  };
}

function parseCloudBillingManagerState(raw: string | null): CloudBillingServiceConfig | null {
  if (!raw) {
    return null;
  }
  try {
    return parseCloudBillingConfigFromSource(JSON.parse(raw), DEFAULT_CLOUD_BILLING_CONFIG);
  } catch {
    return null;
  }
}

function isPlatformRealm(value: unknown): value is PlatformRealm {
  return value === "internal" || value === "external";
}

function isPlatformAppStatus(value: unknown): value is PlatformAppStatus {
  return value === "draft" || value === "active" || value === "suspended" || value === "archived";
}

function isPlatformDeploymentStatus(value: unknown): value is PlatformDeploymentStatus {
  return (
    value === "not_deployed" ||
    value === "queued" ||
    value === "deploying" ||
    value === "deployed" ||
    value === "failed" ||
    value === "destroying" ||
    value === "destroyed"
  );
}

function isPlatformDeploymentStrategy(value: unknown): value is PlatformDeploymentStrategy {
  return value === "terraform_cloud" || value === "local_terraform";
}

function isPlatformOperationType(value: unknown): value is PlatformOperationType {
  return value === "create" || value === "update" || value === "redeploy" || value === "delete" || value === "destroy";
}

function isPlatformOperationStatus(value: unknown): value is PlatformOperationStatus {
  return value === "queued" || value === "running" || value === "succeeded" || value === "failed" || value === "canceled";
}

function normalizePlatformRealm(value: unknown, fallback: PlatformRealm = "external"): PlatformRealm {
  const normalized = asString(value).toLowerCase();
  return isPlatformRealm(normalized) ? normalized : fallback;
}

function normalizePlatformAppStatus(value: unknown, fallback: PlatformAppStatus = "draft"): PlatformAppStatus {
  const normalized = asString(value).toLowerCase();
  return isPlatformAppStatus(normalized) ? normalized : fallback;
}

function normalizePlatformDeploymentStatus(
  value: unknown,
  fallback: PlatformDeploymentStatus = "not_deployed",
): PlatformDeploymentStatus {
  const normalized = asString(value).toLowerCase();
  return isPlatformDeploymentStatus(normalized) ? normalized : fallback;
}

function normalizePlatformDeploymentStrategy(
  value: unknown,
  fallback: PlatformDeploymentStrategy = "terraform_cloud",
): PlatformDeploymentStrategy {
  const normalized = asString(value).toLowerCase();
  return isPlatformDeploymentStrategy(normalized) ? normalized : fallback;
}

function normalizePlatformOperationType(value: unknown, fallback: PlatformOperationType = "update"): PlatformOperationType {
  const normalized = asString(value).toLowerCase();
  return isPlatformOperationType(normalized) ? normalized : fallback;
}

function normalizePlatformOperationStatus(
  value: unknown,
  fallback: PlatformOperationStatus = "queued",
): PlatformOperationStatus {
  const normalized = asString(value).toLowerCase();
  return isPlatformOperationStatus(normalized) ? normalized : fallback;
}

function normalizeJsonObject(value: unknown): Record<string, unknown> {
  return asRecord(value) ?? {};
}

function parsePlatformManagementConfigFromSource(
  source: unknown,
  defaults: PlatformManagementConfig,
): PlatformManagementConfig {
  const parsed = asRecord(source) ?? {};
  const defaultDomain = asString(parsed.defaultDomain, asString(parsed.default_domain, defaults.defaultDomain))
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")
    .trim() || defaults.defaultDomain;
  const notificationFallbackChannels = dedupePreserveOrder(
    asStringList(
      parsed.notificationFallbackChannels ??
      parsed.notification_fallback_channels ??
      defaults.notificationFallbackChannels,
    )
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry): entry is PlatformNotificationFallbackChannel => entry === "email" || entry === "sms"),
  ) as PlatformNotificationFallbackChannel[];
  return {
    graphqlEndpoint: asString(parsed.graphqlEndpoint, asString(parsed.graphql_endpoint, defaults.graphqlEndpoint)),
    defaultDomain,
    defaultCloudProvider: asString(
      parsed.defaultCloudProvider,
      asString(parsed.default_cloud_provider, defaults.defaultCloudProvider),
    ) || defaults.defaultCloudProvider,
    defaultDeploymentStrategy: normalizePlatformDeploymentStrategy(
      parsed.defaultDeploymentStrategy ?? parsed.default_deployment_strategy,
      defaults.defaultDeploymentStrategy,
    ),
    defaultTemplateSourceRepo: asString(
      parsed.defaultTemplateSourceRepo,
      asString(parsed.default_template_source_repo, defaults.defaultTemplateSourceRepo),
    ) || defaults.defaultTemplateSourceRepo,
    defaultTemplateRef: asString(
      parsed.defaultTemplateRef,
      asString(parsed.default_template_ref, defaults.defaultTemplateRef),
    ) || defaults.defaultTemplateRef,
    productionHostnamePattern: asString(
      parsed.productionHostnamePattern,
      asString(parsed.production_hostname_pattern, defaults.productionHostnamePattern),
    ) || defaults.productionHostnamePattern,
    previewHostnamePattern: asString(
      parsed.previewHostnamePattern,
      asString(parsed.preview_hostname_pattern, defaults.previewHostnamePattern),
    ) || defaults.previewHostnamePattern,
    requestTimeoutMs: Math.max(
      1_000,
      Math.min(120_000, asPositiveIntegerValue(parsed.requestTimeoutMs ?? parsed.request_timeout_ms, defaults.requestTimeoutMs)),
    ),
    notificationBrowserSubscriptionSearchActionName: normalizeGraphQLActionName(
      asString(
        parsed.notificationBrowserSubscriptionSearchActionName,
        asString(parsed.notification_browser_subscription_search_action_name, defaults.notificationBrowserSubscriptionSearchActionName),
      ),
      defaults.notificationBrowserSubscriptionSearchActionName,
    ),
    notificationBrowserSubscriptionBrowseActionName: normalizeGraphQLActionName(
      asString(
        parsed.notificationBrowserSubscriptionBrowseActionName,
        asString(parsed.notification_browser_subscription_browse_action_name, defaults.notificationBrowserSubscriptionBrowseActionName),
      ),
      defaults.notificationBrowserSubscriptionBrowseActionName,
    ),
    notificationBrowserSubscriptionStatsActionName: normalizeGraphQLActionName(
      asString(
        parsed.notificationBrowserSubscriptionStatsActionName,
        asString(parsed.notification_browser_subscription_stats_action_name, defaults.notificationBrowserSubscriptionStatsActionName),
      ),
      defaults.notificationBrowserSubscriptionStatsActionName,
    ),
    notificationFallbackChannels,
  };
}

function parsePlatformManagementManagerState(raw: string | null): PlatformManagementConfig | null {
  if (!raw) {
    return null;
  }
  try {
    return parsePlatformManagementConfigFromSource(JSON.parse(raw), DEFAULT_PLATFORM_MANAGEMENT_CONFIG);
  } catch {
    return null;
  }
}

function isUserPreferenceSortOrder(value: unknown): value is UserPreferenceSortOrder {
  return value === "newest_first" || value === "oldest_first";
}

function isUserNotificationDeviceTarget(value: unknown): value is UserNotificationDeviceTarget {
  return value === "" || value === "favorite_device" || value === "all_devices";
}

function isResolvedNotificationDeviceTarget(value: unknown): value is ResolvedNotificationDeviceTarget {
  return value === "current_device" || value === "favorite_device" || value === "all_devices";
}

function resolveUserNotificationDeviceTarget(value: UserNotificationDeviceTarget): ResolvedNotificationDeviceTarget {
  return value || "current_device";
}

function getUserNotificationDeviceTargetLabel(value: UserNotificationDeviceTarget): string {
  if (value === "favorite_device") {
    return "Favorite device";
  }
  if (value === "all_devices") {
    return "All devices";
  }
  return "Current device";
}

function isNotificationFallbackChannel(value: unknown): value is PlatformNotificationFallbackChannel {
  return value === "email" || value === "sms";
}

function isNotificationPreferenceProviderKey(value: unknown): value is PlatformNotificationPreferenceProviderKey {
  return (
    value === "web-push:browser_push" ||
    value === "smtp:default" ||
    value === "sms:default"
  );
}

function normalizeNotificationPreferenceProviderKey(
  value: unknown,
  fallback: PlatformNotificationPreferenceProviderKey,
): PlatformNotificationPreferenceProviderKey {
  const normalized = asString(value).toLowerCase();
  return isNotificationPreferenceProviderKey(normalized) ? normalized : fallback;
}

function normalizeUserPreferences(source: unknown): UserPreferences {
  const record = asRecord(source) ?? {};
  const notifications = asRecord(record.notifications) ?? {};
  const sorting = asRecord(record.sorting) ?? {};
  const primaryProviderKey = normalizeNotificationPreferenceProviderKey(
    notifications.primaryProviderKey ?? notifications.primary_provider_key,
    DEFAULT_USER_PREFERENCES.notifications.primaryProviderKey,
  );
  const rawFallbackProviderKey = asString(
    notifications.fallbackProviderKey ?? notifications.fallback_provider_key,
  ).toLowerCase();
  const fallbackProviderKey = rawFallbackProviderKey && isNotificationPreferenceProviderKey(rawFallbackProviderKey)
    ? rawFallbackProviderKey
    : DEFAULT_USER_PREFERENCES.notifications.fallbackProviderKey;
  const rawBrowserPushDeviceTarget = asString(
    notifications.browserPushDeviceTarget ?? notifications.browser_push_device_target,
  ).toLowerCase();
  return {
    notifications: {
      primaryProviderKey,
      fallbackProviderKey: fallbackProviderKey === primaryProviderKey ? "" : fallbackProviderKey,
      browserPushDeviceTarget: isUserNotificationDeviceTarget(rawBrowserPushDeviceTarget)
        ? rawBrowserPushDeviceTarget
        : DEFAULT_USER_PREFERENCES.notifications.browserPushDeviceTarget,
    },
    sorting: {
      searchResultsDateOrder: isUserPreferenceSortOrder(
        sorting.searchResultsDateOrder ?? sorting.search_results_date_order,
      )
        ? (sorting.searchResultsDateOrder ?? sorting.search_results_date_order) as UserPreferenceSortOrder
        : DEFAULT_USER_PREFERENCES.sorting.searchResultsDateOrder,
    },
    updatedAt: asString(record.updatedAt, asString(record.updated_at)),
  };
}

function parseUserPreferencesState(raw: string | null): UserPreferences | null {
  if (!raw) {
    return null;
  }
  try {
    return normalizeUserPreferences(JSON.parse(raw));
  } catch {
    return null;
  }
}

function normalizeBillingNumber(value: unknown): number {
  const amount = asNumberValue(value, 0);
  return Number.isFinite(amount) ? amount : 0;
}

function normalizeBillingPercent(value: unknown): number {
  const percent = asNumberValue(value, 0);
  if (!Number.isFinite(percent)) {
    return 0;
  }
  return Math.max(-999, Math.min(999, percent));
}

function normalizeCloudBillingBreakdown(value: unknown, currency: string): CloudBillingCostBreakdown[] {
  return asArray(value)
    .map((entry) => {
      const record = asRecord(entry);
      if (!record) {
        return null;
      }
      return {
        label: asString(record.label, asString(record.name, "Uncategorized")),
        amount: normalizeBillingNumber(record.amount ?? record.cost),
        currency: normalizeCloudBillingCurrency(record.currency, currency),
        percent: normalizeBillingPercent(record.percent ?? record.percentage),
      };
    })
    .filter((entry): entry is CloudBillingCostBreakdown => entry !== null);
}

function normalizeCloudBillingServiceCost(value: unknown, fallbackCurrency: string): CloudBillingServiceCost | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }
  const serviceId = firstNonEmptyValue([
    record.serviceId,
    record.service_id,
    record.id,
    record.key,
  ]);
  const name = firstNonEmptyValue([
    record.name,
    record.displayName,
    record.display_name,
    serviceId,
  ]);
  if (!serviceId || !name) {
    return null;
  }
  const currency = normalizeCloudBillingCurrency(record.currency, fallbackCurrency);
  const monthToDateCost = normalizeBillingNumber(record.monthToDateCost ?? record.month_to_date_cost ?? record.currentCost ?? record.cost);
  const forecastCost = normalizeBillingNumber(record.forecastCost ?? record.forecast_cost ?? record.projectedCost ?? monthToDateCost);
  const previousMonthCost = normalizeBillingNumber(record.previousMonthCost ?? record.previous_month_cost ?? record.previousCost);
  const budgetMonthly = normalizeBillingNumber(record.budgetMonthly ?? record.budget_monthly ?? record.monthlyBudget ?? record.budget);
  const dailyAverageCost = normalizeBillingNumber(record.dailyAverageCost ?? record.daily_average_cost);
  const provider = normalizeCloudBillingProvider(record.provider);
  const providerLabel = firstNonEmptyValue([
    record.providerLabel,
    record.provider_label,
    record.providerName,
    record.provider_name,
  ]) || getCloudBillingProviderLabel(provider);
  return {
    serviceId,
    name,
    provider,
    providerLabel,
    accountRef: asString(record.accountRef, asString(record.account_ref, asString(record.accountId, ""))),
    region: asString(record.region, "global"),
    environment: asString(record.environment, "Platform"),
    owner: asString(record.owner, "Platform"),
    currency,
    periodStart: asString(record.periodStart, asString(record.period_start, "")),
    periodEnd: asString(record.periodEnd, asString(record.period_end, "")),
    monthToDateCost,
    forecastCost,
    previousMonthCost,
    budgetMonthly,
    dailyAverageCost,
    costChangePercent: normalizeBillingPercent(record.costChangePercent ?? record.cost_change_percent),
    status: normalizeCloudBillingStatus(record.status, forecastCost, budgetMonthly),
    lastUpdated: asString(record.lastUpdated, asString(record.last_updated, nowStamp())),
    breakdown: normalizeCloudBillingBreakdown(record.breakdown ?? record.components, currency),
  };
}

function buildCloudBillingProviderTotals(
  services: CloudBillingServiceCost[],
  currency: string,
): CloudBillingProviderTotal[] {
  const totals = new Map<string, CloudBillingProviderTotal>();
  for (const service of services) {
    const providerLabel = service.providerLabel || getCloudBillingProviderLabel(service.provider);
    const key = `${service.provider}|${providerLabel}`;
    const existing = totals.get(key) ?? {
      provider: service.provider,
      providerLabel,
      currency,
      monthToDateCost: 0,
      forecastCost: 0,
      budgetMonthly: 0,
      serviceCount: 0,
    };
    existing.monthToDateCost += service.monthToDateCost;
    existing.forecastCost += service.forecastCost;
    existing.budgetMonthly += service.budgetMonthly;
    existing.serviceCount += 1;
    totals.set(key, existing);
  }
  return [...totals.values()].sort((left, right) => right.monthToDateCost - left.monthToDateCost);
}

function normalizeCloudBillingProviderTotal(value: unknown, fallbackCurrency: string): CloudBillingProviderTotal | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }
  const provider = normalizeCloudBillingProvider(record.provider);
  const providerLabel = firstNonEmptyValue([
    record.providerLabel,
    record.provider_label,
    record.providerName,
    record.provider_name,
  ]) || getCloudBillingProviderLabel(provider);
  return {
    provider,
    providerLabel,
    currency: normalizeCloudBillingCurrency(record.currency, fallbackCurrency),
    monthToDateCost: normalizeBillingNumber(record.monthToDateCost ?? record.month_to_date_cost ?? record.cost),
    forecastCost: normalizeBillingNumber(record.forecastCost ?? record.forecast_cost),
    budgetMonthly: normalizeBillingNumber(record.budgetMonthly ?? record.budget_monthly ?? record.budget),
    serviceCount: asPositiveIntegerValue(record.serviceCount ?? record.service_count, 1),
  };
}

function normalizeCloudBillingSummaryPayload(payload: unknown): CloudBillingSummary {
  const record = asRecord(payload) ?? {};
  const currency = normalizeCloudBillingCurrency(record.currency, cloudBillingConfig.currency);
  const services = asArray(record.services ?? record.items)
    .map((entry) => normalizeCloudBillingServiceCost(entry, currency))
    .filter((entry): entry is CloudBillingServiceCost => entry !== null);
  const totalsRecord = asRecord(record.totals);
  const generatedAt = asString(record.generatedAt, asString(record.generated_at, nowStamp()));
  const periodStart = asString(record.periodStart, asString(record.period_start, services[0]?.periodStart ?? ""));
  const periodEnd = asString(record.periodEnd, asString(record.period_end, services[0]?.periodEnd ?? ""));
  const fallbackTotals = {
    monthToDateCost: services.reduce((total, service) => total + service.monthToDateCost, 0),
    forecastCost: services.reduce((total, service) => total + service.forecastCost, 0),
    previousMonthCost: services.reduce((total, service) => total + service.previousMonthCost, 0),
    budgetMonthly: services.reduce((total, service) => total + service.budgetMonthly, 0),
    dailyAverageCost: services.reduce((total, service) => total + service.dailyAverageCost, 0),
  };
  const providerTotals = asArray(record.providerTotals ?? record.provider_totals)
    .map((entry) => normalizeCloudBillingProviderTotal(entry, currency))
    .filter((entry): entry is CloudBillingProviderTotal => entry !== null);

  return {
    ok: asBooleanValue(record.ok) ?? true,
    generatedAt,
    currency,
    periodStart,
    periodEnd,
    totals: {
      monthToDateCost: normalizeBillingNumber(totalsRecord?.monthToDateCost ?? totalsRecord?.month_to_date_cost ?? fallbackTotals.monthToDateCost),
      forecastCost: normalizeBillingNumber(totalsRecord?.forecastCost ?? totalsRecord?.forecast_cost ?? fallbackTotals.forecastCost),
      previousMonthCost: normalizeBillingNumber(totalsRecord?.previousMonthCost ?? totalsRecord?.previous_month_cost ?? fallbackTotals.previousMonthCost),
      budgetMonthly: normalizeBillingNumber(totalsRecord?.budgetMonthly ?? totalsRecord?.budget_monthly ?? fallbackTotals.budgetMonthly),
      dailyAverageCost: normalizeBillingNumber(totalsRecord?.dailyAverageCost ?? totalsRecord?.daily_average_cost ?? fallbackTotals.dailyAverageCost),
    },
    providerTotals: providerTotals.length > 0 ? providerTotals : buildCloudBillingProviderTotals(services, currency),
    services,
    warnings: asStringList(record.warnings),
  };
}

function normalizeGraphQLEndpoint(rawEndpoint: string): string {
  const trimmed = asString(rawEndpoint, SHELL_GRAPHQL_ENDPOINT_FALLBACK).trim();
  if (!trimmed) {
    return SHELL_GRAPHQL_ENDPOINT_FALLBACK;
  }

  try {
    const parsed = new URL(trimmed);
    const pathname = parsed.pathname || "/";
    if (pathname === "/") {
      parsed.pathname = "/graphql";
    } else if (!pathname.endsWith("/graphql") && !pathname.endsWith("/graphql/")) {
      parsed.pathname = pathname.endsWith("/") ? `${pathname}graphql` : `${pathname}/graphql`;
    }
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    const endpoint = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    const normalizedEndpoint = endpoint.replace(/\/+$/, "");
    if (normalizedEndpoint.endsWith("/graphql")) {
      return normalizedEndpoint;
    }
    if (!normalizedEndpoint.endsWith("/graphql")) {
      return `${normalizedEndpoint}/graphql`;
    }
    return normalizedEndpoint;
  }
}

function parseStatePayload(raw: string | null): StorageState | null {
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as StorageState;
  } catch {
    return null;
  }
}

function isView(value: unknown): value is ViewId {
  return (
    value === "overview" ||
    value === "system-status" ||
    value === "runtime-status" ||
    value === "billing" ||
    value === "auth-gateways" ||
    value === "mfe-management" ||
    value === "organization" ||
    value === "deployments" ||
    value === "notifications" ||
    value === "templates" ||
    value === "sync-lab" ||
    value === "realtime-lab" ||
    value === "preferences"
  );
}

function isGateway(value: unknown): value is GatewayKind {
  return value === "internal" || value === "external";
}

function isAccountStatus(value: unknown): value is AccountStatus {
  return value === "active" || value === "pending" || value === "disabled";
}

function isRegistryChannel(value: unknown): value is RegistryChannel {
  return value === "all" || value === "preview" || value === "prod";
}

function isPublishChannel(value: unknown): value is PublishChannel {
  return value === "preview" || value === "prod";
}

function isAuthAppFilter(value: unknown): value is AuthAppFilter {
  return value === "all" || value === "enabled" || value === "disabled";
}

function createId(prefix: "acct" | "svc"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function asStringRecord(value: unknown): Record<string, unknown> | null {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function firstRecordValue(target: Record<string, unknown> | null, keys: string[]): Record<string, unknown> | null {
  for (const key of keys) {
    const candidate = asStringRecord(target?.[key]);
    if (candidate && Object.keys(candidate).length > 0) {
      return candidate;
    }
  }
  return null;
}

function parseMfeManagerState(raw: string | null): MfeRegistryConfig | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<MfeRegistryConfig>;
    const channel = parsed.channel;
    return {
      baseUrl: asString(parsed.baseUrl, "").replace(/\/+$/, ""),
      query: asString(parsed.query, ""),
      channel: isRegistryChannel(channel) ? channel : "all",
      selectedModuleKey: typeof parsed.selectedModuleKey === "string" ? parsed.selectedModuleKey : null,
      pageSize: normalizePageSize(parsed.pageSize, MFE_MODULE_PAGE_SIZE_OPTIONS, DEFAULT_MFE_MODULE_PAGE_SIZE),
      offset: normalizeOffsetValue(parsed.offset),
      versionPageSize: normalizePageSize(
        parsed.versionPageSize,
        MFE_VERSION_PAGE_SIZE_OPTIONS,
        DEFAULT_MFE_VERSION_PAGE_SIZE,
      ),
      versionOffset: normalizeOffsetValue(parsed.versionOffset),
    };
  } catch {
    return null;
  }
}

function parseAuthGatewayManagerState(raw: string | null): AuthGatewayBackendConfig | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawAppsPath = asString(parsed.appsPath, DEFAULT_AUTH_APPS_PATH);
    const rawAppPath = asString(parsed.appPath, DEFAULT_AUTH_APP_PATH);
    const rawUpsertPath = asString(parsed.upsertPath, DEFAULT_AUTH_UPSERT_PATH);
    const rawDeleteOwnedPath = asString(parsed.deleteOwnedPath, DEFAULT_AUTH_DELETE_OWNED_PATH);
    return {
      baseUrl: sanitizeConfiguredBaseUrl(asString(parsed.baseUrl)) || DEFAULT_AUTH_GATEWAY_BASE_URL,
      appsPath: normalizeBasePath(rawAppsPath, DEFAULT_AUTH_APPS_PATH),
      appPath: normalizeBasePath(rawAppPath, DEFAULT_AUTH_APP_PATH),
      upsertPath: normalizeBasePath(rawUpsertPath, DEFAULT_AUTH_UPSERT_PATH),
      deleteOwnedPath: normalizeBasePath(rawDeleteOwnedPath, DEFAULT_AUTH_DELETE_OWNED_PATH),
    };
  } catch {
    return null;
  }
}

function readStorageState(key: string): string | null {
  void key;
  return null;
}

function writeStorageState(key: string, value: string): void {
  contractStorageMutationGeneration += 1;
  if (key === USER_PREFERENCES_STATE_KEY) {
    scheduleContractPreferencesWrite(value);
    return;
  }
  scheduleContractStorageWrite(key, value);
}

function readStorage(): string | null {
  return null;
}

function writeStorage(value: string): void {
  contractStorageMutationGeneration += 1;
  scheduleContractStorageWrite(STORAGE_KEY, value);
}

function scheduleContractStorageWrite(stateKey: string, value: string): void {
  const runtime = activeContractRuntime;
  const contractKey = CONTRACT_STORAGE_KEY_BY_STATE_KEY.get(stateKey);
  if (
    !runtime
    || !contractKey
    || !contractStorageHydrated
    || !contractCapabilityAvailable(runtime, "storage")
  ) {
    return;
  }

  const previous = contractStorageWriteChains.get(contractKey) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      if (activeContractRuntime !== runtime || !contractStorageHydrated) return;
      const result = await runtime.services.storage.set(contractKey, value, { sensitivity: "private" });
      if (!result.ok) {
        runtime.services.telemetry.error(result.error, {
          capability: "storage",
          action: "set",
          key: contractKey,
        });
      }
    });
  contractStorageWriteChains.set(contractKey, next);
  void next.finally(() => {
    if (contractStorageWriteChains.get(contractKey) === next) {
      contractStorageWriteChains.delete(contractKey);
    }
  });
}

function scheduleContractPreferencesWrite(value: string): Promise<void> {
  const runtime = activeContractRuntime;
  if (
    !runtime
    || !contractStorageHydrated
    || !contractCapabilityAvailable(runtime, "preferences")
  ) {
    return Promise.reject(new Error("Preferences are not ready to be saved."));
  }

  const preferences = parseUserPreferencesState(value);
  if (!preferences) {
    return Promise.reject(new Error("Preferences could not be serialized."));
  }
  const scoped = createScopedPreferences(runtime.services.preferences, ["applications", "internal"]);
  const previous = contractPreferencesWriteChain ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      if (activeContractRuntime !== runtime || !contractStorageHydrated) {
        throw new Error("The preferences save was interrupted while the app was reloading.");
      }
      const reloadedPreferences = await scoped.write(preferences as unknown as JsonObject);
      userPreferences = normalizeUserPreferences(reloadedPreferences);
      const legacyKey = CONTRACT_STORAGE_KEY_BY_STATE_KEY.get(USER_PREFERENCES_STATE_KEY);
      if (legacyKey) {
        const removed = await runtime.services.storage.delete(legacyKey);
        if (!removed.ok) runtime.services.telemetry.error(removed.error, {
          capability: "storage",
          action: "delete-migrated-internal-preferences",
          key: legacyKey,
        });
      }
    });
  contractPreferencesWriteChain = next;
  void next.catch((error) => {
      runtime.services.telemetry.error(error, {
        capability: "preferences",
        action: "set",
        scope: "applications.internal",
      });
    }).finally(() => {
    if (contractPreferencesWriteChain === next) contractPreferencesWriteChain = null;
  });
  return next;
}

function applyContractStoredValue(stateKey: string, value: string): void {
  if (stateKey === STORAGE_KEY) {
    const parsed = parseStatePayload(value);
    if (parsed) Object.assign(state, normalizeState(parsed));
    return;
  }
  if (stateKey === MFE_REGISTRY_STATE_KEY) {
    const parsed = parseMfeManagerState(value);
    if (parsed) mfeRegistryConfig = parsed;
    return;
  }
  if (stateKey === AUTH_GATEWAY_STATE_KEY) {
    const parsed = parseAuthGatewayManagerState(value);
    if (parsed) authGatewayConfig = parsed;
    return;
  }
  if (stateKey === VM_STATS_CONFIG_STATE_KEY) {
    const parsed = parseVmStatsManagerState(value);
    if (parsed) vmStatsConfig = parsed;
    return;
  }
  if (stateKey === RUNTIME_STATUS_CONFIG_STATE_KEY) {
    const parsed = parseRuntimeStatusManagerState(value);
    if (parsed) runtimeStatusConfig = parsed;
    return;
  }
  if (stateKey === CLOUD_BILLING_CONFIG_STATE_KEY) {
    const parsed = parseCloudBillingManagerState(value);
    if (parsed) cloudBillingConfig = parsed;
    return;
  }
  if (stateKey === PLATFORM_MANAGEMENT_CONFIG_STATE_KEY) {
    const parsed = parsePlatformManagementManagerState(value);
    if (parsed) platformManagementConfig = parsed;
    return;
  }
  if (stateKey === USER_PREFERENCES_STATE_KEY) {
    const parsed = parseUserPreferencesState(value);
    if (parsed) userPreferences = parsed;
  }
}

function persistAllContractBackedState(): void {
  saveState();
  persistMfeRegistryConfig();
  persistAuthGatewayConfig();
  persistVmStatsConfig();
  persistRuntimeStatusConfig();
  persistCloudBillingConfig();
  persistPlatformManagementConfig();
}

function contractPreferenceIdentityKey(snapshot: AuthSnapshot | null): string {
  if (!snapshot) {
    return "unavailable";
  }
  return `${snapshot.status}:${snapshot.subject ?? ""}`;
}

const PREFERENCE_RETRY_INITIAL_DELAY_MS = 250;
const PREFERENCE_RETRY_MAX_DELAY_MS = 5_000;
const PREFERENCES_LOADING_GATE_CLASS = "preferences-loading-gate";

function setPreferenceLoadingGate(failedAttempts: number): void {
  if (!appRoot) return;
  appRoot.setAttribute("aria-busy", "true");
  appRoot.querySelector<HTMLElement>(":scope > .app-shell")?.setAttribute("inert", "");
  document.getElementById(TOUCH_NAV_PORTAL_ID)?.setAttribute("inert", "");

  let gate = appRoot.querySelector<HTMLElement>(`:scope > .${PREFERENCES_LOADING_GATE_CLASS}`);
  if (!gate) {
    gate = document.createElement("section");
    gate.className = PREFERENCES_LOADING_GATE_CLASS;
    gate.setAttribute("role", "status");
    gate.setAttribute("aria-live", "polite");
    gate.setAttribute("aria-atomic", "true");
    gate.innerHTML = `
      <div class="preferences-loading-gate__card">
        <span class="preferences-loading-gate__spinner" aria-hidden="true"></span>
        <h1>Loading your preferences</h1>
        <p data-preferences-loading-message></p>
      </div>
    `;
    appRoot.append(gate);
  }

  const message = gate.querySelector<HTMLElement>("[data-preferences-loading-message]");
  if (message) {
    message.textContent = failedAttempts > 0
      ? "Preferences are temporarily unavailable. Retrying automatically before opening the app."
      : "The app will open as soon as your account settings are ready.";
  }
}

function clearPreferenceLoadingGate(): void {
  if (!appRoot) return;
  appRoot.removeAttribute("aria-busy");
  appRoot.querySelector<HTMLElement>(":scope > .app-shell")?.removeAttribute("inert");
  document.getElementById(TOUCH_NAV_PORTAL_ID)?.removeAttribute("inert");
  appRoot.querySelector<HTMLElement>(`:scope > .${PREFERENCES_LOADING_GATE_CLASS}`)?.remove();
}

function waitForPreferenceRetry(
  delayMs: number,
  runtime: ShellRuntimeV1,
  sequence: number,
): Promise<void> {
  return new Promise((resolve) => {
    let timeoutHandle = 0;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (timeoutHandle) window.clearTimeout(timeoutHandle);
      runtime.signal.removeEventListener("abort", finish);
      resolve();
    };

    if (
      runtime.signal.aborted
      || sequence !== contractStorageHydrationSequence
      || activeContractRuntime !== runtime
    ) {
      finish();
      return;
    }

    timeoutHandle = window.setTimeout(finish, delayMs);
    runtime.signal.addEventListener("abort", finish, { once: true });
  });
}

async function hydrateContractStorage(
  runtime: ShellRuntimeV1,
  rawProps: MfeManagerProps | Record<string, unknown> | null | undefined,
): Promise<void> {
  const sequence = ++contractStorageHydrationSequence;
  contractStorageHydrated = false;
  const mutationGeneration = contractStorageMutationGeneration;
  requireContractCapability(runtime, "storage");
  requireContractCapability(runtime, "preferences");

  const entries = [...CONTRACT_STORAGE_KEY_BY_STATE_KEY.entries()].filter(
    ([stateKey]) => stateKey !== USER_PREFERENCES_STATE_KEY,
  );
  const preferenceIdentityKey = contractPreferenceIdentityKey(activeContractAuthSnapshot);
  const shouldHydratePreferences = contractPreferencesHydratedIdentityKey !== preferenceIdentityKey;
  if (shouldHydratePreferences) setPreferenceLoadingGate(0);
  const trackedRecordCount = entries.length + (shouldHydratePreferences ? 1 : 0);
  const [reads, preferenceLoad] = await Promise.all([
    Promise.all(entries.map(async ([stateKey, contractKey]) => {
    try {
      const result = await runtime.services.storage.get<string>(contractKey);
      if (!result.ok) {
        runtime.services.telemetry.error(result.error, {
          capability: "storage",
          action: "get",
          key: contractKey,
        });
        throw new Error(`Shell storage contract failed for '${contractKey}': ${result.error.message}`);
      }
      const storedValue = result.value?.value;
      return {
        stateKey,
        found: storedValue !== undefined && storedValue !== null,
        value: typeof storedValue === "string" ? storedValue : JSON.stringify(storedValue ?? ""),
      };
    } catch (error) {
      runtime.services.telemetry.error(error, {
        capability: "storage",
        action: "get",
        key: contractKey,
      });
      throw error;
    }
    })),
    shouldHydratePreferences
      ? loadPreferencesUntilAvailable(
          () => createScopedPreferences(runtime.services.preferences, ["applications", "internal"]).read(),
          {
            initialDelayMs: PREFERENCE_RETRY_INITIAL_DELAY_MS,
            maxDelayMs: PREFERENCE_RETRY_MAX_DELAY_MS,
            shouldContinue: () => (
              !runtime.signal.aborted
              && sequence === contractStorageHydrationSequence
              && activeContractRuntime === runtime
            ),
            wait: (delayMs) => waitForPreferenceRetry(delayMs, runtime, sequence),
            onFailure: (error, failedAttempts, nextDelayMs) => {
              runtime.services.telemetry.error(error, {
                capability: "preferences",
                action: "get-retry",
                scope: "applications.internal",
                failedAttempts,
                nextDelayMs,
              });
              setPreferenceLoadingGate(failedAttempts);
            },
          },
        )
      : Promise.resolve(null),
  ]);

  if (preferenceLoad?.status === "cancelled") return;
  if (sequence !== contractStorageHydrationSequence || activeContractRuntime !== runtime) return;
  const localStateChangedDuringRead = mutationGeneration !== contractStorageMutationGeneration;
  let restoredRecords = 0;
  if (!localStateChangedDuringRead) {
    for (const record of reads) {
      if (record.found) {
        applyContractStoredValue(record.stateKey, record.value);
        restoredRecords += 1;
      }
    }
    if (shouldHydratePreferences) {
      const remotePreferences = preferenceLoad?.status === "loaded" ? preferenceLoad.value : null;
      userPreferences = remotePreferences
        ? normalizeUserPreferences(remotePreferences)
        : {
            notifications: { ...DEFAULT_USER_PREFERENCES.notifications },
            sorting: { ...DEFAULT_USER_PREFERENCES.sorting },
            updatedAt: "",
          };
      contractPreferencesHydratedIdentityKey = preferenceIdentityKey;
      if (remotePreferences) {
        restoredRecords += 1;
      }
    }

    setModuleRegistryConfigFromProps(rawProps);
    setAuthGatewayConfigFromProps(rawProps);
    setVmStatsConfigFromProps(rawProps);
    setRuntimeStatusConfigFromProps(rawProps);
    setCloudBillingConfigFromProps(rawProps);
    setPlatformManagementConfigFromProps(rawProps);
    if (contractCapabilityAvailable(runtime, "navigation")) {
      const navigationView = navigationViewFromTarget(runtime.services.navigation.current());
      if (navigationView) state.activeView = navigationView;
    }
  }

  contractStorageHydrated = true;
  persistAllContractBackedState();
  if (!contractStorageActiveReported) {
    contractStorageActiveReported = true;
    runtime.services.telemetry.event("mfe.internal.operations.contract_storage_active", {
      restoredRecords,
      initializedRecords: trackedRecordCount - restoredRecords,
      preservedLocalMutation: localStateChangedDuringRead,
      storageMode: "contract-only",
    });
  }
  render();
  clearPreferenceLoadingGate();
  maybeLoadDataForActiveView(state.activeView);
}

async function invalidateContractAdministrativeCaches(reason: string): Promise<void> {
  const runtime = activeContractRuntime;
  if (!runtime) return;
  requireContractCapability(runtime, "cache");

  const results = await Promise.all(
    CONTRACT_ADMIN_CACHE_NAMESPACES.map((namespace) => runtime.services.cache.invalidate(namespace)),
  );
  let invalidatedEntries = 0;
  for (const result of results) {
    if (result.ok) invalidatedEntries += result.value;
    else runtime.services.telemetry.error(result.error, { capability: "cache", action: "invalidate", reason });
  }
  runtime.services.telemetry.event("mfe.internal.operations.contract_cache_invalidated", {
    policy: "network-only",
    reason,
    invalidatedEntries,
  });
}

function normalizeAuthGatewayAccount(raw: unknown): AuthGatewayAccount {
  if (!raw || typeof raw !== "object") {
    return {
      id: createId("acct"),
      username: "",
      email: "",
      displayName: "",
      role: "member",
      status: "pending",
      lastActive: "Never",
      notes: "",
      updatedAt: nowStamp(),
    };
  }

  const source = raw as Record<string, unknown>;
  return {
    id: asString(source.id, createId("acct")),
    username: asString(source.username, ""),
    email: asString(source.email, ""),
    displayName: asString(source.displayName, asString(source.name, "")),
    role: asString(source.role, "member"),
    status: isAccountStatus(source.status) ? source.status : "pending",
    lastActive: asString(source.lastActive, "Never"),
    notes: asString(source.notes, ""),
    updatedAt: asString(source.updatedAt, nowStamp()),
  };
}

function normalizeMfeEntry(raw: unknown): RegistryModuleSummary {
  if (!raw || typeof raw !== "object") {
    return {
      module_key: "",
      provider: null,
      component_type: null,
      latest_version_preview: null,
      latest_version_prod: null,
      latest_published_at_preview: null,
      latest_published_at_prod: null,
      versions_total: 0,
      updated_at: nowStamp(),
    };
  }

  const source = raw as Record<string, unknown>;
  const versionsTotalRaw = typeof source.versions_total === "number" ? source.versions_total : Number(source.versions_total);

  return {
    module_key: asString(source.module_key, ""),
    provider: asString(source.provider, "") || null,
    component_type: asString(source.component_type, "") || null,
    latest_version_preview: asString(source.latest_version_preview, "") || null,
    latest_version_prod: asString(source.latest_version_prod, "") || null,
    latest_published_at_preview: asString(source.latest_published_at_preview, "") || null,
    latest_published_at_prod: asString(source.latest_published_at_prod, "") || null,
    versions_total: Number.isFinite(versionsTotalRaw) && versionsTotalRaw >= 0 ? Math.trunc(versionsTotalRaw) : 0,
    updated_at: asString(source.updated_at, nowStamp()),
  };
}

function normalizeMfeVersion(raw: unknown): RegistryModuleVersion {
  if (!raw || typeof raw !== "object") {
    return {
      module_key: "",
      module_version: "",
      channel: "preview",
      bundle_url: "",
      manifest_url: "",
      published_at: null,
      provider: null,
      component_type: null,
      release: {},
      definition_ref: {},
      seed_ref: {},
      definition: {},
      seed: {},
      checksums: {},
      screenshots: [],
      integrations: {},
      parameters: [],
      updated_by: null,
      created_at: nowStamp(),
      updated_at: nowStamp(),
    };
  }

  const source = raw as Record<string, unknown>;
  const channel = isPublishChannel(source.channel) ? source.channel : "preview";

  return {
    module_key: asString(source.module_key, ""),
    module_version: asString(source.module_version, ""),
    channel,
    bundle_url: asString(source.bundle_url, ""),
    manifest_url: asString(source.manifest_url, ""),
    published_at:
      typeof source.published_at === "string" && source.published_at.trim() ? source.published_at.trim() : null,
    provider: asString(source.provider, "") || null,
    component_type: asString(source.component_type, "") || null,
    release: asRecord(source.release) ?? {},
    definition_ref: asRecord(source.definition_ref) ?? {},
    seed_ref: asRecord(source.seed_ref) ?? {},
    definition: asRecord(source.definition) ?? {},
    seed: asRecord(source.seed) ?? {},
    checksums: asRecord(source.checksums) ?? {},
    screenshots: Array.isArray(source.screenshots) ? source.screenshots : [],
    integrations: asRecord(source.integrations) ?? {},
    parameters: (Array.isArray(source.parameters) || typeof source.parameters === "object" || source.parameters === null)
      ? source.parameters ?? []
      : [],
    updated_by: asString(source.updated_by, "") || null,
    created_at: asString(source.created_at, nowStamp()),
    updated_at: asString(source.updated_at, nowStamp()),
  };
}

function normalizeMfeDetails(raw: unknown): RegistryModuleDetails {
  if (!raw || typeof raw !== "object") {
    return {
      module: normalizeMfeEntry(null),
      versions: [],
      latest_preview: null,
      latest_prod: null,
      versions_total: 0,
      versions_limit: DEFAULT_MFE_VERSION_PAGE_SIZE,
      versions_offset: 0,
    };
  }

  const source = raw as Record<string, unknown>;
  const module = normalizeMfeEntry(source.module);
  const versions = asArray(source.versions).map(normalizeMfeVersion);
  const versionsTotalRaw = Number(source.versions_total ?? module.versions_total ?? versions.length);
  const versionsLimitRaw = Number(source.versions_limit ?? versions.length);
  const versionsOffsetRaw = Number(source.versions_offset ?? 0);
  const versionsTotal =
    Number.isFinite(versionsTotalRaw) && versionsTotalRaw >= 0 ? Math.trunc(versionsTotalRaw) : versions.length;
  const versionsLimit =
    Number.isFinite(versionsLimitRaw) && versionsLimitRaw >= 1
      ? Math.trunc(versionsLimitRaw)
      : DEFAULT_MFE_VERSION_PAGE_SIZE;
  const versionsOffset =
    Number.isFinite(versionsOffsetRaw) && versionsOffsetRaw >= 0 ? Math.trunc(versionsOffsetRaw) : 0;

  return {
    module,
    versions,
    latest_preview:
      typeof source.latest_preview === "object" && source.latest_preview !== null
        ? normalizeMfeVersion(source.latest_preview)
        : versions.find((entry) => entry.channel === "preview" && entry.module_version === module.latest_version_preview) ?? null,
    latest_prod:
      typeof source.latest_prod === "object" && source.latest_prod !== null
        ? normalizeMfeVersion(source.latest_prod)
        : versions.find((entry) => entry.channel === "prod" && entry.module_version === module.latest_version_prod) ?? null,
    versions_total: versionsTotal,
    versions_limit: versionsLimit,
    versions_offset: versionsOffset,
  };
}

function normalizeAuthGatewayApp(raw: unknown): RegistryAuthGatewayApp {
  if (!raw || typeof raw !== "object") {
    return {
      slug: "",
      display_name: "",
      base_url: "",
      base_urls: [],
      enabled: true,
      module_key: null,
      created_at: nowStamp(),
      updated_at: nowStamp(),
    };
  }

  const source = raw as Record<string, unknown>;
  const baseUrl = asString(source.base_url, "");
  const baseUrls = asArray(source.base_urls).map((entry) => asString(entry, ""));
  const normalizedBaseUrls = Array.from(new Set(baseUrls.filter((entry) => entry.length > 0)));
  if (baseUrl && !normalizedBaseUrls.includes(baseUrl)) {
    normalizedBaseUrls.unshift(baseUrl);
  }

  return {
    slug: asString(source.slug, ""),
    display_name: asString(source.display_name, ""),
    base_url: baseUrl,
    base_urls: normalizedBaseUrls,
    enabled: source.enabled === true,
    module_key: asString(source.module_key, "") || null,
    created_at: asString(source.created_at, nowStamp()),
    updated_at: asString(source.updated_at, nowStamp()),
  };
}

function parseAuthGatewayBaseUrls(baseUrl: string, raw: string): string[] {
  const normalizedBaseUrl = asString(baseUrl, "");
  const normalizedList = asString(raw, "")
    .split(/[,\n]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  if (normalizedList.length > 0) {
    const deduped = Array.from(new Set(normalizedList));
    if (normalizedBaseUrl && !deduped.includes(normalizedBaseUrl)) {
      deduped.unshift(normalizedBaseUrl);
    }
    return deduped;
  }

  return normalizedBaseUrl ? [normalizedBaseUrl] : [];
}

function normalizeState(raw: StorageState | null | undefined): OperationsState {
  const defaults = buildDefaultState();
  const activeView = isView(raw?.activeView) ? raw.activeView : defaults.activeView;
  const activeGateway = isGateway(raw?.activeGateway) ? raw.activeGateway : defaults.activeGateway;

  const internalAccounts = asArray(raw?.authGatewayAccounts?.internal).map(normalizeAuthGatewayAccount);
  const externalAccounts = asArray(raw?.authGatewayAccounts?.external).map(normalizeAuthGatewayAccount);

  const normalizedMfes = asArray(raw?.mfeCatalog).map(normalizeMfeEntry);

  const authGatewayAccounts: Record<GatewayKind, AuthGatewayAccount[]> = {
    internal: internalAccounts.length > 0 ? internalAccounts : defaults.authGatewayAccounts.internal,
    external: externalAccounts.length > 0 ? externalAccounts : defaults.authGatewayAccounts.external,
  };

  return {
    activeView,
    activeGateway,
    authGatewayAccounts,
    mfeCatalog: normalizedMfes.length > 0 ? normalizedMfes : defaults.mfeCatalog,
  };
}

function buildDefaultState(): OperationsState {
  const now = nowStamp();
  return {
    activeView: "overview",
    activeGateway: "internal",
    authGatewayAccounts: {
      internal: [
        {
          id: createId("acct"),
          username: "internal-admin",
          email: "ops-internal@suncoast.internal",
          displayName: "Internal Platform",
          role: "Administrator",
          status: "active",
          lastActive: "Just now",
          notes: "Seed account for internal directory login management.",
          updatedAt: now,
        },
      ],
      external: [
        {
          id: createId("acct"),
          username: "external-admin",
          email: "ops-external@suncoast.internal",
          displayName: "External Identity",
          role: "Operator",
          status: "active",
          lastActive: "1h ago",
          notes: "Seed account for external identity provider synchronization.",
          updatedAt: now,
        },
      ],
    },
    mfeCatalog: [],
  };
}

const persisted = parseStatePayload(readStorage());
const state: OperationsState = normalizeState(persisted ?? undefined);

const defaultMfeRegistryConfig: MfeRegistryConfig = {
  baseUrl: "",
  query: "",
  channel: "all",
  selectedModuleKey: null,
  pageSize: DEFAULT_MFE_MODULE_PAGE_SIZE,
  offset: 0,
  versionPageSize: DEFAULT_MFE_VERSION_PAGE_SIZE,
  versionOffset: 0,
};

const defaultAuthGatewayConfig: AuthGatewayBackendConfig = {
  baseUrl: DEFAULT_AUTH_GATEWAY_BASE_URL,
  appsPath: DEFAULT_AUTH_APPS_PATH,
  appPath: DEFAULT_AUTH_APP_PATH,
  upsertPath: DEFAULT_AUTH_UPSERT_PATH,
  deleteOwnedPath: DEFAULT_AUTH_DELETE_OWNED_PATH,
};

const defaultVmStatsConfig: VmStatsServiceConfig = parseVmStatsConfigFromSource({}, DEFAULT_VM_STATS_CONFIG);
const defaultRuntimeStatusConfig: RuntimeStatusServiceConfig = parseRuntimeStatusConfigFromSource(
  {},
  DEFAULT_RUNTIME_STATUS_CONFIG,
);
const defaultCloudBillingConfig: CloudBillingServiceConfig = parseCloudBillingConfigFromSource(
  {},
  DEFAULT_CLOUD_BILLING_CONFIG,
);

let mfeRegistryConfig = parseMfeManagerState(readStorageState(MFE_REGISTRY_STATE_KEY)) ?? defaultMfeRegistryConfig;
let authGatewayConfig = parseAuthGatewayManagerState(readStorageState(AUTH_GATEWAY_STATE_KEY)) ?? defaultAuthGatewayConfig;
let vmStatsConfig = parseVmStatsManagerState(readStorageState(VM_STATS_CONFIG_STATE_KEY)) ?? defaultVmStatsConfig;
let runtimeStatusConfig =
  parseRuntimeStatusManagerState(readStorageState(RUNTIME_STATUS_CONFIG_STATE_KEY)) ?? defaultRuntimeStatusConfig;
let cloudBillingConfig =
  parseCloudBillingManagerState(readStorageState(CLOUD_BILLING_CONFIG_STATE_KEY)) ?? defaultCloudBillingConfig;
let platformManagementConfig =
  parsePlatformManagementManagerState(readStorageState(PLATFORM_MANAGEMENT_CONFIG_STATE_KEY)) ??
  DEFAULT_PLATFORM_MANAGEMENT_CONFIG;
let userPreferences =
  parseUserPreferencesState(readStorageState(USER_PREFERENCES_STATE_KEY)) ??
  { ...DEFAULT_USER_PREFERENCES, updatedAt: nowStamp() };
let preferenceBrowserSubscriptionsStatus: "idle" | "loading" | "ready" | "error" = "idle";
let preferenceBrowserSubscriptionsMessage = "";
let preferenceBrowserSubscriptions: PlatformNotificationBrowserSubscriptionSearchResult[] = [];
let preferenceBrowserSubscriptionsLoading = false;
let preferenceSaveSequence = 0;
type PlatformNotificationTestStatus = "idle" | "checking" | "ready" | "unavailable" | "sending" | "sent" | "error";
type PlatformNotificationTestTargetType = NotificationTestTargetType;
const DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS: PlatformNotificationSubscriptionBrowseFilters = {
  query: "",
  field: "all",
  namePrefix: "",
  status: "",
  permission: "",
  persistent: "any",
  hasEndpoint: "any",
  dateField: "last_seen_at",
  datePreset: "all",
  dateStart: "",
  dateEnd: "",
  bucket: "hour",
  limit: 50,
  scanLimit: 500,
};
let platformNotificationTestStatus: PlatformNotificationTestStatus = "idle";
let platformNotificationTestMessage = "Check this browser before sending a test notification.";
let platformNotificationTestRequestId = "";
let platformNotificationTestCorrelationId = "";
let platformNotificationTestContext: PlatformBrowserNotificationContext | null = null;
let platformNotificationTestSubject = "Notification delivery test";
let platformNotificationTestBody = "This is a test notification from the internal operations page.";
let platformNotificationTargetAppId: string | null = null;
let platformNotificationTargetOrganizationId: string | null = null;
let platformNotificationTestProviderKey: PlatformNotificationTestProviderKey =
  normalizePlatformNotificationTestProviderKey(userPreferences.notifications.primaryProviderKey);
let platformNotificationsPanel: PlatformNotificationsPanel = "test";
let platformNotificationTemplatesPanel: PlatformNotificationTemplatesPanel = "list";
let platformNotificationTestTemplateId = "";
let platformNotificationTestParametersJson = "";
let platformNotificationTestPresentationJson = `{
  "url": "/",
  "actions": [
    { "id": "open", "label": "Open app", "url": "/" }
  ]
}`;
let platformNotificationTestTargetType: PlatformNotificationTestTargetType = "current_browser";
let platformNotificationTestBrowserSubscriptionId = "";
let platformNotificationTestUserTarget = "";
let platformNotificationTestEmailTarget = "";
let platformNotificationSubscriptionSearchField: PlatformNotificationSubscriptionSearchField = "all";
let platformNotificationSubscriptionSearchQuery = "";
let platformNotificationSubscriptionSearchStatus: PlatformNotificationSubscriptionSearchStatus = "idle";
let platformNotificationSubscriptionSearchMessage = "";
let platformNotificationSubscriptionSearchResults: PlatformNotificationBrowserSubscriptionSearchResult[] = [];
let platformNotificationSubscriptionBrowseFilters: PlatformNotificationSubscriptionBrowseFilters = {
  ...DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS,
};
let platformNotificationSubscriptionBrowseStatus: PlatformNotificationSubscriptionBrowseStatus = "idle";
let platformNotificationSubscriptionBrowseMessage = "Load subscription stats or browse records for the selected app.";
let platformNotificationSubscriptionBrowseResults: PlatformNotificationBrowserSubscriptionBrowseResult[] = [];
let platformNotificationSubscriptionBrowseStats: PlatformNotificationSubscriptionStats | null = null;
let platformNotificationSubscriptionBrowseOffset = 0;
let platformNotificationSubscriptionBrowseNextOffset: number | null = null;
let platformNotificationSubscriptionBrowseTotalRecords = 0;
let platformNotificationSubscriptionBrowseMatchingRecords = 0;
let platformNotificationSubscriptionBrowseMatchingExact = true;
let platformNotificationSubscriptionBrowseScanTruncated = false;
let platformNotificationTemplates: PlatformNotificationTemplateRecord[] = [];
let platformNotificationTemplatesLoaded = false;
let platformNotificationTemplatesStatus: PlatformNotificationTemplateLoadStatus = "idle";
let platformNotificationTemplatesMessage = "Load notification templates to review Directus-backed content.";
let platformNotificationTemplateFormMode: PlatformNotificationTemplateFormMode = "existing";
let selectedPlatformNotificationTemplateId: string | null = null;
let platformDeploymentsPanel: PlatformDeploymentsPanel = "apps";
let mfeListLoading = false;
let mfeListLoaded = false;
let mfeListLoadSequence = 0;
let mfeCatalogTotal = 0;
let mfeDetailsLoading = false;
let mfeDetailsLoadingModuleKey: string | null = null;
let mfeDetailsLoadSequence = 0;
let mfeRegistryDetails: RegistryModuleDetails | null = null;
let authGatewayAppsLoading = false;
let authGatewayApps: RegistryAuthGatewayApp[] = [];
let authGatewayAppsTotal = 0;
let authGatewayAppsFilter: AuthAppFilter = "all";
let editingAuthGatewayAppSlug: string | null = null;
let monitoredSystems: VmSystemProfile[] = [];
let systemStatusSystemsLoading = false;
let systemStatusSystemsLoaded = false;
let systemStatusSelectedId: string | null = ORACLE_CLOUD_DIRECTUS_VM.id;
let systemStatusSelectedServiceId: string | null = null;
let systemStatusDetailsOpen = false;
let systemStatusDetailTab: SystemStatusDetailTab = "storage";
let systemStatusServiceStateFilter: VmStatsServiceStateFilter = "running";
let systemStatusLogRange: VmStatsLogRange = "today";
let systemStatusLogDialogServiceId: string | null = null;
let systemStatusLogFileDialogPath: string | null = null;
let systemStatusLogsLoadingServiceId: string | null = null;
let systemStatusLogsLoadSequence = 0;
let systemStatusLogFileLoadingPath: string | null = null;
let systemStatusLogFileLoadSequence = 0;
let systemStatusLogsError: string | null = null;
let systemStatusLogFileError: string | null = null;
let systemStatusHardwareDialogOpen = false;
let systemStatusHardwareLoading = false;
let systemStatusHardwareLoadingSystemId: string | null = null;
let systemStatusHardwareLoadSequence = 0;
let systemStatusHardwareError: string | null = null;
let systemStatusHardwareExpandedNodeId: string | null = null;
let systemStatusHardwareDialogScrollTop = 0;
let systemStatusSummaryLoading = false;
let systemStatusSummaryRefreshHandle: number | null = null;
let systemStatusLoading = false;
let systemStatusLoadingSystemId: string | null = null;
let systemStatusSnapshotLoadSequence = 0;
let systemStatusDetailSectionLoading: string | null = null;
let systemStatusDetailSectionLoadingSystemId: string | null = null;
let systemStatusDetailSectionLoadSequence = 0;
let systemStatusError: string | null = null;
let systemStatusBySystem: Record<string, VmSystemStats> = {};
let runtimeStatusSummary: RuntimeCanarySummary | null = null;
let runtimeStatusLoading = false;
let runtimeStatusLoaded = false;
let runtimeStatusError: string | null = null;
let runtimeStatusSelectedRunDetail: RuntimeCanaryRunDetail | null = null;
let runtimeStatusRunDetailLoadingId: string | null = null;
let runtimeStatusActionInFlightKey: string | null = null;
let cloudBillingSummary: CloudBillingSummary | null = null;
let cloudBillingLoading = false;
let cloudBillingLoaded = false;
let cloudBillingError: string | null = null;
let platformOrganizations: PlatformOrganization[] = [];
let platformApps: PlatformApp[] = [];
let platformAppOperations: PlatformAppOperation[] = [];
let platformAppOperationSteps: PlatformAppOperationStep[] = [];
let platformManagementLoading = false;
let platformManagementLoaded = false;
let platformManagementError: string | null = null;
let platformManagementRefreshing = false;
let platformManagementStatusPollHandle: number | null = null;
const platformOperationOpenDetailKeys = new Set<string>();
let editingPlatformAppId: string | null = null;
let selectedPlatformAppDetailId: string | null = null;
let editingPlatformOrganizationId: string | null = null;
let creatingPlatformOrganization = false;
let platformOperationInFlightKey: string | null = null;
let platformAppConfirmationDialog: PlatformAppConfirmationDialogState | null = null;
let platformDeploySecretsDialogOpen = false;
let platformDeploySecretsLoading = false;
let platformDeploySecretsSaving = false;
const emptyPlatformDeploySecretsDraft = (): PlatformDeploySecretsInput => ({
  tfe_token: "",
  tfe_agent_pool_id: "",
  tfe_organization: "",
  cloudflare_token: "",
  cloudflare_account_id: "",
  cloudflare_zone_id: "",
  github_auth_mode: "token",
  github_token: "",
  github_app_id: "",
  github_app_installation_id: "",
  github_app_private_key: "",
});
const PLATFORM_DEPLOY_SECRET_FIELDS: Array<{
  name: keyof PlatformDeploySecretsInput;
  label: string;
  type?: string;
  placeholder?: string;
  control?: "input" | "textarea";
  rows?: number;
}> = [
  { name: "tfe_token", label: "Terraform Cloud token", type: "password" },
  { name: "tfe_agent_pool_id", label: "Terraform agent pool id", placeholder: "apool-..." },
  { name: "tfe_organization", label: "Terraform organization" },
  { name: "cloudflare_token", label: "Cloudflare API token", type: "password" },
  { name: "cloudflare_account_id", label: "Cloudflare account id" },
  { name: "cloudflare_zone_id", label: "Cloudflare zone id" },
];
const PLATFORM_DEPLOY_GITHUB_TOKEN_SECRET_FIELDS: typeof PLATFORM_DEPLOY_SECRET_FIELDS = [
  { name: "github_token", label: "GitHub source token", type: "password" },
];
const PLATFORM_DEPLOY_GITHUB_APP_SECRET_FIELDS: typeof PLATFORM_DEPLOY_SECRET_FIELDS = [
  { name: "github_app_id", label: "GitHub App ID" },
  { name: "github_app_installation_id", label: "GitHub App installation ID" },
  {
    name: "github_app_private_key",
    label: "GitHub App private key",
    control: "textarea",
    placeholder: "-----BEGIN RSA PRIVATE KEY-----",
    rows: 7,
  },
];
let platformDeploySecretsDraft: PlatformDeploySecretsInput = emptyPlatformDeploySecretsDraft();
let platformDeploySecretsFeedback: PlatformDeploySecretsFeedback | null = null;
let platformDeploySecretsConfiguredKeys = new Set<string>();

type PublishToProdDialogState = {
  moduleKey: string;
  moduleVersion: string;
  sourceChannel: PublishChannel;
  targetChannel: PublishChannel;
};
let publishToProdDialog: PublishToProdDialogState | null = null;
let publishToProdSubmitting = false;

function isMobileViewport(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(MFE_MOBILE_BREAKPOINT_QUERY).matches;
}

function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

function buildVmStatsUrl(path: string, params?: URLSearchParams): string {
  const base = normalizeVmStatsBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const query = params && params.toString().length > 0 ? `?${params.toString()}` : "";

  if (/^https?:\/\//i.test(base)) {
    return `${new URL(`${normalizedPath}${query}`, base).toString()}`;
  }

  if (base.startsWith("/")) {
    return `${base}${normalizedPath}${query}`;
  }

  return `${window.location.origin}/${base.replace(/\/+$/, "")}${normalizedPath}${query}`;
}

function normalizeVmStatsBaseUrl(): string {
  const configured = sanitizeConfiguredBaseUrl(vmStatsConfig.baseUrl);
  return configured || DEFAULT_VM_STATS_BASE_URL;
}

function normalizeVmStatsActionPath(): string {
  const configured = vmStatsConfig.actionPath;
  return configured || DEFAULT_VM_STATS_HASURA_ACTION_PATH;
}

function resolveVmStatsSystemsPath(): string {
  return vmStatsConfig.systemsPath || DEFAULT_VM_STATS_SYSTEMS_PATH;
}

function resolveVmStatsSnapshotPath(): string {
  return vmStatsConfig.snapshotPath || DEFAULT_VM_STATS_SNAPSHOT_PATH;
}

function resolveVmStatsGraphQLEndpoint(): string {
  const configuredGraphqlEndpoint = vmStatsConfig.graphqlEndpoint;
  return normalizeGraphQLEndpoint(
    configuredGraphqlEndpoint || SHELL_GRAPHQL_ENDPOINT_FALLBACK,
  );
}

async function buildVmStatsHeaders(useHasuraClaims = false): Promise<Headers> {
  void useHasuraClaims;
  return new Headers({
    accept: "application/json",
    "content-type": "application/json",
  });
}

type VmContractGraphqlTransport = "vm_stats" | "runtime_status";

type ParsedContractGraphqlRequest = {
  document: string;
  operationName?: string;
  variables: JsonObject;
};

function parseContractGraphqlRequest(init: RequestInit): ParsedContractGraphqlRequest | null {
  if (typeof init.body !== "string") return null;
  const parsed = parseJsonPayload(init.body);
  const record = asRecord(parsed);
  const document = asString(record?.query);
  if (!document) return null;
  const operationName = asString(record?.operationName);
  return {
    document,
    ...(operationName ? { operationName } : {}),
    variables: (asRecord(record?.variables) ?? {}) as JsonObject,
  };
}

async function requestContractVmGraphql<T>(
  transport: VmContractGraphqlTransport,
  init: RequestInit,
  timeoutMs: number,
): Promise<T> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "graphql");
  const graphqlRequest = parseContractGraphqlRequest(init);
  if (!graphqlRequest) {
    throw new Error(`The ${transport} request is missing a GraphQL document.`);
  }

  const result = await runtime.services.graphql.execute<JsonValue, JsonObject>({
    target: "platform-graphql",
    document: graphqlRequest.document,
    ...(graphqlRequest.operationName ? { operationName: graphqlRequest.operationName } : {}),
    variables: graphqlRequest.variables,
    timeoutMs,
    cacheMode: "bypass",
    signal: init.signal ?? undefined,
  });
  if (result.ok) {
    if (transport === "vm_stats" && !contractVmStatsGraphqlActiveReported) {
      contractVmStatsGraphqlActiveReported = true;
      runtime.services.telemetry.event("mfe.internal.operations.contract_vm_stats_graphql_active", {
        target: "platform-graphql",
        credentialOwner: "shell",
      });
    }
    if (transport === "runtime_status" && !contractRuntimeStatusGraphqlActiveReported) {
      contractRuntimeStatusGraphqlActiveReported = true;
      runtime.services.telemetry.event("mfe.internal.operations.contract_runtime_status_graphql_active", {
        target: "platform-graphql",
        credentialOwner: "shell",
      });
    }
    return result.value as unknown as T;
  }

  const details = asRecord(result.error.details);
  const rawStatus = details?.status;
  const status = typeof rawStatus === "number"
    ? rawStatus
    : Number.parseInt(asString(rawStatus), 10) || 0;
  throw createHttpError(status, extractErrorMessage(details?.response, result.error.message));
}

function resolveVmStatsContractPath(url: string): string | null {
  try {
    const baseUrl = new URL(normalizeVmStatsBaseUrl(), window.location.origin);
    const requestUrl = new URL(url, window.location.origin);
    const basePath = baseUrl.pathname.replace(/\/+$/, "");
    if (requestUrl.origin !== baseUrl.origin) return null;
    if (basePath && requestUrl.pathname !== basePath && !requestUrl.pathname.startsWith(`${basePath}/`)) {
      return null;
    }
    const relativePath = basePath ? requestUrl.pathname.slice(basePath.length) : requestUrl.pathname;
    return `${relativePath || "/"}${requestUrl.search}`;
  } catch {
    return null;
  }
}

async function requestContractVmStatsHttp<T>(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<T> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "http");
  const path = resolveVmStatsContractPath(url);
  if (!path) {
    throw new Error("The VM-statistics request does not resolve to the shell's vm-statistics target.");
  }
  const method = normalizeContractHttpMethod(init.method);
  const body = normalizeContractHttpBody(init.body);
  if (!method || body === null) {
    throw new Error(`The shell HTTP contract cannot represent the ${init.method || "GET"} VM-statistics request.`);
  }
  const headers = Object.fromEntries(new Headers(init.headers).entries());
  delete headers.authorization;

  const result = await runtime.services.http.request<T>({
    target: "vm-statistics",
    path,
    method,
    headers,
    body,
    timeoutMs,
    signal: init.signal ?? undefined,
    cacheMode: init.cache === "no-store" ? "bypass" : "default",
  });
  if (result.ok) {
    if (!contractVmStatsHttpActiveReported) {
      contractVmStatsHttpActiveReported = true;
      runtime.services.telemetry.event("mfe.internal.operations.contract_vm_stats_http_active", {
        target: "vm-statistics",
        credentialOwner: "shell",
      });
    }
    return result.value.data;
  }
  const details = asRecord(result.error.details);
  const rawStatus = details?.status;
  const status = typeof rawStatus === "number"
    ? rawStatus
    : Number.parseInt(asString(rawStatus), 10) || 0;
  throw createHttpError(status, extractErrorMessage(details?.response, result.error.message));
}

async function requestVmStatsJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const timeoutMs = Math.max(DEFAULT_VM_STATS_REQUEST_TIMEOUT_MS, vmStatsConfig.requestTimeoutMs);
  if (parseContractGraphqlRequest(init)) {
    return requestContractVmGraphql<T>("vm_stats", init, timeoutMs);
  }
  return requestContractVmStatsHttp<T>(url, init, timeoutMs);
}

async function requestRuntimeStatusJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  void url;
  const timeoutMs = runtimeStatusConfig.requestTimeoutMs;
  return requestContractVmGraphql<T>("runtime_status", init, timeoutMs);
}

function isVmStatsActionMissingFieldError(message: string, attemptedField?: string): boolean {
  const match = message.match(VM_STATS_GRAPHQL_FIELD_NOT_FOUND_PATTERN);
  if (!match) {
    return false;
  }
  if (!attemptedField) {
    return true;
  }
  return (match[1] ?? "").toLowerCase() === attemptedField.toLowerCase();
}

function isVmStatsGraphqlActionUnavailableMessage(message: string): boolean {
  if (!message) {
    return false;
  }
  if (VM_STATS_GRAPHQL_FIELD_NOT_FOUND_PATTERN.test(message)) {
    return true;
  }
  const normalized = message.toLowerCase();
  if (normalized.includes("did not return vmstatsaction")) {
    return true;
  }
  if (normalized.includes("upstream http 401")) {
    return true;
  }
  if (normalized.includes("authentication hook unauthorized")) {
    return true;
  }
  if (normalized.includes("access-denied")) {
    return true;
  }
  if (normalized.includes("returned payload without snapshot")) {
    return true;
  }
  if (normalized.includes("returned no systems list")) {
    return true;
  }
  if (normalized.includes("discovered graphql action") && normalized.includes("empty payload")) {
    return true;
  }
  return false;
}

function getVmStatsGraphQLErrorUpstreamStatus(error: GraphQLErrorPayload): number | null {
  const upstream = asRecord(error.extensions?.upstream);
  if (!upstream) {
    return null;
  }
  const status = upstream.status;
  if (typeof status === "number" && Number.isFinite(status)) {
    return Math.trunc(status);
  }
  if (typeof status === "string") {
    const parsed = Number.parseInt(status, 10);
    if (Number.isFinite(parsed)) {
      return Math.trunc(parsed);
    }
  }

  const httpStatus = upstream.http_status_code;
  if (typeof httpStatus === "number" && Number.isFinite(httpStatus)) {
    return Math.trunc(httpStatus);
  }
  if (typeof httpStatus === "string") {
    const parsed = Number.parseInt(httpStatus, 10);
    if (Number.isFinite(parsed)) {
      return Math.trunc(parsed);
    }
  }

  return null;
}

function getVmStatsGraphQLErrorUpstreamUrl(error: GraphQLErrorPayload): string {
  const upstream = asRecord(error.extensions?.upstream);
  if (!upstream) {
    return "";
  }
  return asString(upstream.url);
}

function shouldRetryVmStatsWithoutLogsSection(sections: string, message: string, error?: GraphQLErrorPayload): boolean {
  if (!hasVmStatsSection(sections, VM_STATS_LOGS_SECTION)) {
    return false;
  }

  const normalizedMessage = message.toLowerCase();
  const upstreamUrl = getVmStatsGraphQLErrorUpstreamUrl(error ?? {}).toLowerCase();
  const upstreamStatus = getVmStatsGraphQLErrorUpstreamStatus(error ?? {});

  if (upstreamUrl.includes("/stats/logs")) {
    return true;
  }

  return upstreamStatus === 401;
}

function canUseVmStatsGraphql(): boolean {
  return true;
}

function disableVmStatsGraphql(_message: string): void {
  vmStatsGraphqlActionUnavailable = true;
}

function markVmStatsGraphqlActionUnavailable(message: string): void {
  if (isVmStatsGraphqlActionUnavailableMessage(message)) {
    disableVmStatsGraphql(message);
  }
}

function getVmStatsActionNameCandidates(): string[] {
  const configuredName = normalizeGraphQLActionName(vmStatsConfig.hasuraActionName, "");
  const configuredCandidates = dedupePreserveOrder(
    asStringList(vmStatsConfig.hasuraActionCandidates)
      .map((candidate) => normalizeGraphQLActionName(candidate, candidate))
      .filter((candidate) => candidate.length > 0),
  );
  const fallbackCandidates = dedupePreserveOrder(DEFAULT_VM_STATS_ACTION_CANDIDATES);
  return dedupePreserveOrder([
    ...(discoveredVmStatsHasuraActionName ? [discoveredVmStatsHasuraActionName] : []),
    ...(configuredName ? [configuredName] : []),
    ...configuredCandidates,
    ...fallbackCandidates,
  ]);
}

function isDiscoverableVmStatsActionCandidate(name: string): boolean {
  const normalized = name.toLowerCase();
  if (normalized.includes("cms_content") || normalized.includes("content_resolver") || normalized.includes("resolve_content")) {
    return false;
  }
  if (normalized.includes("vm_stats") || normalized.includes("vmstats")) {
    return true;
  }
  if (normalized === "hasurafetchstats" || normalized.endsWith("_hasurafetchstats")) {
    return true;
  }
  return normalized === "stats" || normalized.endsWith("_stats");
}

function scoreVmStatsActionCandidate(name: string): number {
  const normalized = name.toLowerCase();
  if (!isDiscoverableVmStatsActionCandidate(name)) {
    return 0;
  }
  let score = 0;
  if (normalized.includes("vm_stats") || normalized.includes("vmstats")) {
    score += 200;
  }
  if (normalized.includes("hasurafetchstats")) {
    score += 120;
  }
  if (normalized.includes("hasura")) {
    score += 40;
  }
  if (normalized.includes("stats")) {
    score += 80;
  }
  if (normalized.includes("_post")) {
    score += 20;
  }
  if (normalized.includes("action")) {
    score += 10;
  }
  return score;
}

async function discoverVmStatsActionName(headers: Headers, endpoint: string): Promise<string | null> {
  if (discoveredVmStatsHasuraActionName) {
    return discoveredVmStatsHasuraActionName;
  }

  const now = Date.now();
  if (now - vmStatsActionDiscoveryAttemptMs < VM_STATS_ACTION_DISCOVERY_COOLDOWN_MS) {
    return null;
  }
  vmStatsActionDiscoveryAttemptMs = now;

  const payload = {
    query: "query DiscoverMutationFields { __schema { mutationType { fields { name } } } }",
  };

  let introspectionPayload: GraphQLIntrospectionPayload;
  try {
    introspectionPayload = await requestVmStatsJson<GraphQLIntrospectionPayload>(endpoint, {
      method: "POST",
      body: JSON.stringify(payload),
      headers,
    });
  } catch {
    return null;
  }

  const fields = (
    introspectionPayload.data?.__schema?.mutationType?.fields ?? []
  ).map((field) => (field?.name ?? "").trim())
    .filter((name) => name.length > 0)
    .map((name) => name.trim());
  const scored = fields
    .filter((name) => VM_STATS_GRAPHQL_IDENTIFIER_PATTERN.test(name))
    .filter(isDiscoverableVmStatsActionCandidate)
    .map((name) => ({
      name,
      score: scoreVmStatsActionCandidate(name),
    }))
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name));

  const topMatch = scored.find((entry) => entry.score > 0);
  if (!topMatch) {
    return null;
  }
  discoveredVmStatsHasuraActionName = topMatch.name;
  return discoveredVmStatsHasuraActionName;
}

function getRuntimeStatusActionNameCandidates(): string[] {
  const configuredName = normalizeGraphQLActionName(runtimeStatusConfig.hasuraActionName, "");
  const configuredCandidates = dedupePreserveOrder(
    asStringList(runtimeStatusConfig.hasuraActionCandidates)
      .map((candidate) => normalizeGraphQLActionName(candidate, candidate))
      .filter((candidate) => candidate.length > 0),
  );
  const fallbackCandidates = dedupePreserveOrder(DEFAULT_RUNTIME_STATUS_ACTION_CANDIDATES);
  return dedupePreserveOrder([
    ...(discoveredRuntimeStatusHasuraActionName ? [discoveredRuntimeStatusHasuraActionName] : []),
    ...(configuredName ? [configuredName] : []),
    ...configuredCandidates,
    ...fallbackCandidates,
  ]);
}

function scoreRuntimeStatusActionCandidate(name: string): number {
  const normalized = name.toLowerCase();
  let score = 0;
  if (normalized.includes("runtime") && normalized.includes("status")) {
    score += 120;
  }
  if (normalized.includes("canary")) {
    score += 80;
  }
  if (normalized.includes("fetch")) {
    score += 40;
  }
  if (normalized.includes("_post")) {
    score += 20;
  }
  return score;
}

async function discoverRuntimeStatusActionName(headers: Headers, endpoint: string): Promise<string | null> {
  if (discoveredRuntimeStatusHasuraActionName) {
    return discoveredRuntimeStatusHasuraActionName;
  }

  const now = Date.now();
  if (now - runtimeStatusActionDiscoveryAttemptMs < VM_STATS_ACTION_DISCOVERY_COOLDOWN_MS) {
    return null;
  }
  runtimeStatusActionDiscoveryAttemptMs = now;

  const payload = {
    query: "query DiscoverMutationFields { __schema { mutationType { fields { name } } } }",
  };

  let introspectionPayload: GraphQLIntrospectionPayload;
  try {
    introspectionPayload = await requestRuntimeStatusJson<GraphQLIntrospectionPayload>(endpoint, {
      method: "POST",
      body: JSON.stringify(payload),
      headers,
    });
  } catch {
    return null;
  }

  const fields = (
    introspectionPayload.data?.__schema?.mutationType?.fields ?? []
  ).map((field) => (field?.name ?? "").trim())
    .filter((name) => name.length > 0)
    .map((name) => name.trim());
  const scored = fields
    .filter((name) => VM_STATS_GRAPHQL_IDENTIFIER_PATTERN.test(name))
    .map((name) => ({
      name,
      score: scoreRuntimeStatusActionCandidate(name),
    }))
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name));

  const topMatch = scored.find((entry) => entry.score > 0);
  if (!topMatch) {
    return null;
  }
  discoveredRuntimeStatusHasuraActionName = topMatch.name;
  return discoveredRuntimeStatusHasuraActionName;
}

async function requestRuntimeStatusAction<T>(input: Record<string, unknown>): Promise<T> {
  const headers = await buildVmStatsHeaders(true);
  const endpoint = resolveVmStatsGraphQLEndpoint();
  const actionPayload = {
    input,
  };
  const actionCandidates = getRuntimeStatusActionNameCandidates();
  let lastErrorMessage = "Runtime status GraphQL action request failed.";
  let missingFieldErrorSeen = false;

  for (const actionName of actionCandidates) {
    try {
      const payload = {
        query: `mutation RuntimeStatusAction($input: json!) { ${RUNTIME_STATUS_GRAPHQL_MUTATION_FIELD}: ${actionName}(input: $input) }`,
        variables: actionPayload,
      };

      const responsePayload = await requestRuntimeStatusJson<GraphQLEnvelope<{ runtimeStatusAction?: unknown }>>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
        headers,
      });

      const graphQLErrors = responsePayload.errors;
      if (Array.isArray(graphQLErrors) && graphQLErrors.length > 0) {
        const messageCandidates = graphQLErrors
          .map((entry) => (entry?.message ?? "").trim())
          .filter((entry) => entry.length > 0);
        const resolvedMessage = messageCandidates[0] ?? "GraphQL action returned an unknown error.";
        lastErrorMessage = resolvedMessage;
        if (isVmStatsActionMissingFieldError(resolvedMessage, actionName) || isVmStatsActionMissingFieldError(resolvedMessage, RUNTIME_STATUS_GRAPHQL_MUTATION_FIELD)) {
          missingFieldErrorSeen = true;
          continue;
        }
        throw new Error(resolvedMessage);
      }

      const actionResult = responsePayload.data?.[RUNTIME_STATUS_GRAPHQL_MUTATION_FIELD];
      if (!actionResult) {
        lastErrorMessage = `GraphQL response for ${actionName} did not return ${RUNTIME_STATUS_GRAPHQL_MUTATION_FIELD}.`;
        missingFieldErrorSeen = true;
        continue;
      }

      discoveredRuntimeStatusHasuraActionName = actionName;
      return actionResult as T;
    } catch (error) {
      if (error instanceof Error) {
        lastErrorMessage = error.message;
      }
      if (isVmStatsActionMissingFieldError(lastErrorMessage, actionName)) {
        missingFieldErrorSeen = true;
        continue;
      }
      break;
    }
  }

  if (missingFieldErrorSeen) {
    try {
      const discoveredName = await discoverRuntimeStatusActionName(headers, endpoint);
      if (discoveredName && !actionCandidates.includes(discoveredName)) {
        const payload = {
          query: `mutation RuntimeStatusAction($input: json!) { ${RUNTIME_STATUS_GRAPHQL_MUTATION_FIELD}: ${discoveredName}(input: $input) }`,
          variables: actionPayload,
        };
        const responsePayload = await requestRuntimeStatusJson<GraphQLEnvelope<{ runtimeStatusAction?: unknown }>>(endpoint, {
          method: "POST",
          body: JSON.stringify(payload),
          headers,
        });
        if (Array.isArray(responsePayload.errors) && responsePayload.errors.length > 0) {
          const messageCandidates = responsePayload.errors
            .map((entry) => (entry?.message ?? "").trim())
            .filter((entry) => entry.length > 0);
          throw new Error(messageCandidates[0] ?? "GraphQL action returned an unknown error.");
        }

        const actionResult = responsePayload.data?.[RUNTIME_STATUS_GRAPHQL_MUTATION_FIELD];
        if (!actionResult) {
          throw new Error(`Discovered GraphQL action ${discoveredName} returned empty payload.`);
        }
        discoveredRuntimeStatusHasuraActionName = discoveredName;
        return actionResult as T;
      }
    } catch (error) {
      if (error instanceof Error) {
        lastErrorMessage = error.message;
      }
    }
  }

  throw new Error(lastErrorMessage);
}

function parseVmStatsStatus(statusValue: unknown): VmHealthState {
  const normalized = asString(statusValue, "healthy").toLowerCase();
  if (VM_STATS_DEFAULT_STATUSES.has(normalized)) {
    return normalized as VmHealthState;
  }
  return "healthy";
}

function parseVmHealthFromPercent(value: number): number {
  if (value >= VM_STATS_HEALTH_CRITICAL_PERCENT) {
    return VM_STATS_HEALTH_CRITICAL_PERCENT;
  }
  if (value >= VM_STATS_HEALTH_WARNING_PERCENT) {
    return VM_STATS_HEALTH_WARNING_PERCENT;
  }
  return 0;
}

function normalizeVmServiceStatus(value: unknown): VmServiceRuntimeState {
  const normalized = asString(value, "running").toLowerCase();
  if (normalized === "degraded" || normalized === "stopped") {
    return normalized;
  }
  return "running";
}

function isValidVmServiceName(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed === ".") {
    return false;
  }
  return trimmed.charCodeAt(0) !== 9679;
}

function normalizeVmService(raw: unknown): VmSystemService | null {
  const source = asRecord(raw) ?? {};
  const id = asString(source.id, asString(source.name, ""));
  const name = asString(source.name, asString(source.id, ""));
  if (!isValidVmServiceName(id) && !isValidVmServiceName(name)) {
    return null;
  }
  const pid = asPositiveIntegerValue(source.pid, 1);
  return {
    id: isValidVmServiceName(id) ? id : name,
    name: isValidVmServiceName(name) ? name : id,
    status: normalizeVmServiceStatus(source.status),
    pid,
    command: asString(source.command, ""),
    description: asString(source.description, ""),
  };
}

function normalizeVmListeningPort(raw: unknown): VmListeningPort {
  const source = asRecord(raw) ?? {};
  const rawProtocol = asString(source.protocol, "tcp").toLowerCase();
  const protocol = rawProtocol === "udp" ? "udp" : "tcp";
  return {
    protocol: protocol,
    localAddress: asString(source.localAddress, "0.0.0.0"),
    port: asPositiveIntegerValue(source.port, 0),
    serviceId: asString(source.serviceId, ""),
    processName: asString(source.processName, ""),
    pid: asPositiveIntegerValue(source.pid, 0),
    description: asString(source.description, ""),
  };
}

function normalizeVmProcess(raw: unknown): VmProcessInfo | null {
  const source = asRecord(raw);
  if (!source) {
    return null;
  }
  const pid = asPositiveIntegerValue(source.pid, 0);
  const command = asString(source.command, asString(source.name));
  if (!pid && !command) {
    return null;
  }
  return {
    pid,
    ppid: asPositiveIntegerValue(source.ppid, 0),
    user: asString(source.user, "unknown"),
    command,
    cpuPercent: Math.max(0, firstVmStatsNumber([source.cpuPercent, source.cpu_pct, source.cpu]) ?? 0),
    memoryPercent: Math.max(0, firstVmStatsNumber([source.memoryPercent, source.mem_pct, source.memory_pct, source.mem]) ?? 0),
    state: asString(source.state, ""),
    elapsed: asString(source.elapsed, asString(source.elapsed_seconds, "")),
  };
}

function normalizeVmServiceLogSeverity(value: unknown): VmServiceLogSeverity {
  const normalized = asString(value, "info").toLowerCase();
  if (normalized === "warn" || normalized === "warning") {
    return "warn";
  }
  if (normalized === "error") {
    return "error";
  }
  return "info";
}

function normalizeVmServiceLogLine(raw: unknown): VmServiceLogLine {
  const source = asRecord(raw) ?? {};
  return {
    timestamp: asString(source.timestamp, nowStamp()),
    severity: normalizeVmServiceLogSeverity(source.severity),
    message: asString(source.message, "No message"),
  };
}

function normalizeVmLogFile(raw: unknown): VmLogFile | null {
  const source = asRecord(raw);
  if (!source) {
    return null;
  }
  const path = asString(source.path, asString(source.file));
  if (!path || !path.startsWith("/var/log/")) {
    return null;
  }
  return {
    path,
    name: asString(source.name, path.replace(/^\/var\/log\//, "")),
    sizeBytes: Math.max(0, firstVmStatsNumber([source.sizeBytes, source.size_bytes, source.size]) ?? 0),
    modifiedAt: asString(source.modifiedAt, asString(source.modified_at, "")),
  };
}

function normalizeVmHardwareInfo(raw: unknown): VmHardwareInfo | null {
  const source = asRecord(raw);
  if (!source || Object.keys(source).length === 0) {
    return null;
  }
  return source;
}

function getVmHardwareLscpuValue(lscpu: unknown, labels: string[]): string {
  const normalizedLabels = labels.map((label) => label.replace(/:$/, "").toLowerCase());
  const lscpuRecord = asRecord(lscpu);
  const rows = asArray(lscpuRecord?.lscpu);
  for (const row of rows) {
    const record = asRecord(row);
    if (!record) {
      continue;
    }
    const field = asString(record.field).replace(/:$/, "").toLowerCase();
    if (normalizedLabels.includes(field)) {
      return asString(record.data);
    }
  }
  if (lscpuRecord) {
    for (const label of labels) {
      const exact = asString(lscpuRecord[label]);
      if (exact) {
        return exact;
      }
      const withoutColon = label.replace(/:$/, "");
      const normalized = asString(lscpuRecord[withoutColon]);
      if (normalized) {
        return normalized;
      }
    }
  }
  return "";
}

function formatVmHardwareList(items: string[], fallback: string): string {
  const values = dedupePreserveOrder(items.map((item) => item.trim()).filter(Boolean));
  if (values.length === 0) {
    return fallback;
  }
  if (values.length <= 3) {
    return values.join(", ");
  }
  return `${values.slice(0, 3).join(", ")} +${values.length - 3}`;
}

function summarizeVmHardware(hardware: VmHardwareInfo | null | undefined): VmHardwareSummary | null {
  const source = normalizeVmHardwareInfo(hardware);
  if (!source) {
    return null;
  }
  const cpu = asRecord(source.cpu) ?? {};
  const platform = asRecord(source.platform) ?? {};
  const dmi = asRecord(platform.dmi) ?? {};
  const pci = asRecord(source.pci) ?? {};
  const usb = asRecord(source.usb) ?? {};
  const blockRoot = asRecord(source.block_devices);
  const networkRows = asArray(source.network_interfaces)
    .map(asRecord)
    .filter((entry): entry is Record<string, unknown> => Boolean(entry));
  const blockRows = blockRoot
    ? asArray(blockRoot.blockdevices)
    : asArray(source.block_devices);
  const pciDevices = asArray(pci.devices);
  const pciSysfsDevices = asArray(pci.sysfs_devices);
  const logicalCpuCount = firstVmStatsNumber([cpu.logical_cpu_count, cpu.logicalCpuCount]);
  const coresDetected = firstVmStatsNumber([cpu.cores_detected, cpu.coresDetected]);
  const socketsDetected = firstVmStatsNumber([cpu.sockets_detected, cpu.socketsDetected]);
  const flagsCount = firstVmStatsNumber([cpu.flags_count, cpu.flagsCount]) ?? asArray(cpu.flags).length;
  const pciCount = firstVmStatsNumber([pci.count]) ?? Math.max(pciDevices.length, pciSysfsDevices.length);
  const cpuModel = firstNonEmptyValue([
    asString(cpu.model_name),
    getVmHardwareLscpuValue(cpu.lscpu, ["Model name", "BIOS Model name", "CPU"]),
    asString(cpu.vendor_id),
  ]);
  const platformName = firstNonEmptyValue([
    [asString(dmi.sys_vendor), asString(dmi.product_name), asString(dmi.product_version)]
      .filter(Boolean)
      .join(" "),
    [asString(dmi.board_vendor), asString(dmi.board_name)]
      .filter(Boolean)
      .join(" "),
  ]);
  const networkNames = networkRows.map((row) => {
    const name = asString(row.name);
    const state = asString(row.operstate);
    return state ? `${name} ${state}` : name;
  });
  const blockNames = blockRows
    .map((row) => {
      const record = asRecord(row) ?? {};
      return asString(record.name, asString(record.kname, asString(record.model)));
    });
  const topology = [
    logicalCpuCount !== null ? `${logicalCpuCount} logical` : "",
    coresDetected !== null ? `${coresDetected} cores` : "",
    socketsDetected !== null ? `${socketsDetected} socket${socketsDetected === 1 ? "" : "s"}` : "",
  ].filter(Boolean).join(" / ");
  return {
    cpuModel: cpuModel || "Unknown CPU",
    cpuTopology: topology || "Unknown topology",
    platform: platformName || "Unknown platform",
    kernel: asString(platform.kernel, "Unknown kernel"),
    virtualization: asString(platform.virtualization, "Unknown"),
    pciDevices: pciCount > 0 ? `${pciCount} device${pciCount === 1 ? "" : "s"}` : "No PCI inventory",
    usb: asBooleanValue(usb.available) === false ? "No USB output" : asString(usb.raw) ? "USB inventory available" : "Unknown",
    blockDevices: blockRows.length > 0
      ? `${blockRows.length} device${blockRows.length === 1 ? "" : "s"}: ${formatVmHardwareList(blockNames, "unnamed")}`
      : "No block inventory",
    networkInterfaces: networkRows.length > 0
      ? `${networkRows.length} interface${networkRows.length === 1 ? "" : "s"}: ${formatVmHardwareList(networkNames, "unnamed")}`
      : "No network inventory",
    flags: flagsCount > 0 ? `${flagsCount} CPU flag${flagsCount === 1 ? "" : "s"}` : "No flags reported",
    rawDetail: isVmHardwareRawLoaded(source) ? "Full raw detail loaded" : "Summary detail loaded",
  };
}

function formatVmHardwareByteCount(value: unknown): string {
  const bytes = firstVmStatsNumber([value]);
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) {
    return "";
  }
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  const rounded = size < 10 && unitIndex > 0 ? Math.round(size * 10) / 10 : Math.round(size);
  return `${rounded} ${units[unitIndex]}`;
}

function vmHardwareNodeId(...parts: Array<string | number>): string {
  return parts
    .map((part) => String(part).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""))
    .filter(Boolean)
    .join("--") || "hardware-node";
}

function createVmHardwareTreeNode(
  id: string,
  label: string,
  meta?: string,
  details?: unknown,
  children?: VmHardwareTreeNode[],
): VmHardwareTreeNode {
  return {
    id,
    label,
    meta: meta || undefined,
    details,
    children: children?.filter((child) => Boolean(child.label)) ?? [],
  };
}

function parseVmHardwareUsbDevices(raw: unknown): VmHardwareTreeNode[] {
  const text = asString(raw);
  if (!text) {
    return [];
  }
  const groups: Array<{ summary: string; lines: string[] }> = [];
  let current: { summary: string; lines: string[] } | null = null;
  for (const line of text.split("\n")) {
    const trimmed = line.trimEnd();
    if (/^Bus\s+\d+\s+Device\s+\d+:/i.test(trimmed)) {
      if (current) {
        groups.push(current);
      }
      current = { summary: trimmed.trim(), lines: [trimmed] };
      continue;
    }
    if (current) {
      current.lines.push(trimmed);
    }
  }
  if (current) {
    groups.push(current);
  }
  if (groups.length === 0) {
    return [
      createVmHardwareTreeNode(
        vmHardwareNodeId("usb", "raw"),
        "USB inventory",
        "raw output",
        { raw: text },
      ),
    ];
  }
  return groups.map((group, index) => {
    const idMatch = group.summary.match(/\bID\s+([0-9a-fA-F:]+)/);
    const label = group.summary.replace(/^Bus\s+\d+\s+Device\s+\d+:\s*/i, "").trim() || `USB device ${index + 1}`;
    return createVmHardwareTreeNode(
      vmHardwareNodeId("usb", index, label),
      label,
      idMatch?.[1] ? `ID ${idMatch[1]}` : undefined,
      {
        summary: group.summary,
        raw: group.lines.join("\n").trim(),
      },
    );
  });
}

function buildVmHardwareBlockDeviceNode(raw: unknown, index: number, parentId = "block"): VmHardwareTreeNode | null {
  const source = asRecord(raw);
  if (!source) {
    return null;
  }
  const name = firstNonEmptyValue([
    asString(source.name),
    asString(source.kname),
    asString(source.path),
    `block-${index + 1}`,
  ]);
  const type = asString(source.type);
  const model = asString(source.model);
  const size = formatVmHardwareByteCount(source.size);
  const meta = [type, model, size].filter(Boolean).join(" · ");
  const children = asArray(source.children)
    .map((child, childIndex) => buildVmHardwareBlockDeviceNode(child, childIndex, `${parentId}-${name}`))
    .filter((child): child is VmHardwareTreeNode => Boolean(child));
  return createVmHardwareTreeNode(
    vmHardwareNodeId(parentId, index, name),
    name,
    meta,
    source,
    children,
  );
}

function parseVmHardwareKernelModules(raw: unknown): VmHardwareTreeNode[] {
  const text = asString(raw);
  if (!text) {
    return [];
  }
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) {
    return [];
  }
  return [
    createVmHardwareTreeNode(
      vmHardwareNodeId("kernel-modules", "loaded"),
      "Loaded kernel modules",
      `${lines.length} module${lines.length === 1 ? "" : "s"}`,
      {
        count: lines.length,
        raw: text,
      },
    ),
  ];
}

function buildVmHardwareTree(hardware: VmHardwareInfo | null | undefined): VmHardwareTreeNode[] {
  const source = normalizeVmHardwareInfo(hardware);
  if (!source) {
    return [];
  }
  const nodes: VmHardwareTreeNode[] = [];
  const cpu = asRecord(source.cpu);
  if (cpu) {
    const processors = asArray(cpu.processors)
      .map(asRecord)
      .filter((processor): processor is Record<string, unknown> => Boolean(processor));
    const processorNodes = processors.length > 0
      ? processors.map((processor, index) => {
        const processorId = firstNonEmptyValue([asString(processor.processor), String(index)]);
        const model = asString(processor["model name"], asString(processor.Processor, asString(cpu.model_name, "Processor")));
        const mhz = firstVmStatsNumber([processor["cpu MHz"], processor.cpu_mhz]);
        return createVmHardwareTreeNode(
          vmHardwareNodeId("cpu", index, processorId),
          `Processor ${processorId}`,
          [model, mhz !== null ? `${Math.round(mhz)} MHz` : ""].filter(Boolean).join(" · "),
          processor,
        );
      })
      : [
        createVmHardwareTreeNode(
          vmHardwareNodeId("cpu", "package"),
          "Processor package",
          summarizeVmHardware(source)?.cpuTopology,
          cpu,
        ),
      ];
    nodes.push(createVmHardwareTreeNode(
      vmHardwareNodeId("category", "processors"),
      "Processors",
      `${processorNodes.length} item${processorNodes.length === 1 ? "" : "s"}`,
      cpu,
      processorNodes,
    ));
  }

  const platform = asRecord(source.platform);
  if (platform) {
    const dmi = asRecord(platform.dmi);
    const platformChildren = [
      dmi ? createVmHardwareTreeNode(
        vmHardwareNodeId("platform", "system"),
        firstNonEmptyValue([asString(dmi.product_name), asString(dmi.board_name), "System"]),
        firstNonEmptyValue([asString(dmi.sys_vendor), asString(dmi.board_vendor)]),
        dmi,
      ) : null,
      createVmHardwareTreeNode(
        vmHardwareNodeId("platform", "kernel"),
        "Kernel",
        asString(platform.kernel, "not reported"),
        { kernel: platform.kernel },
      ),
      createVmHardwareTreeNode(
        vmHardwareNodeId("platform", "virtualization"),
        "Virtualization",
        asString(platform.virtualization, "not reported"),
        { virtualization: platform.virtualization },
      ),
    ].filter((child): child is VmHardwareTreeNode => Boolean(child));
    nodes.push(createVmHardwareTreeNode(
      vmHardwareNodeId("category", "platform"),
      "System devices",
      `${platformChildren.length} item${platformChildren.length === 1 ? "" : "s"}`,
      platform,
      platformChildren,
    ));
  }

  const pci = asRecord(source.pci);
  if (pci) {
    const pciRows = (asArray(pci.devices).length > 0 ? asArray(pci.devices) : asArray(pci.sysfs_devices))
      .map(asRecord)
      .filter((device): device is Record<string, unknown> => Boolean(device));
    const pciChildren = pciRows.map((device, index) => {
      const label = firstNonEmptyValue([
        [asString(device.vendor), asString(device.device)].filter(Boolean).join(" "),
        asString(device.device_id),
        asString(device.slot),
        `PCI device ${index + 1}`,
      ]);
      const meta = [asString(device.class), asString(device.driver), asString(device.slot)].filter(Boolean).join(" · ");
      return createVmHardwareTreeNode(
        vmHardwareNodeId("pci", index, label),
        label,
        meta,
        device,
      );
    });
    if (asString(pci.raw_verbose)) {
      pciChildren.push(createVmHardwareTreeNode(
        vmHardwareNodeId("pci", "raw-verbose"),
        "Verbose PCI output",
        "raw lspci output",
        { raw: pci.raw_verbose },
      ));
    }
    nodes.push(createVmHardwareTreeNode(
      vmHardwareNodeId("category", "pci"),
      "PCI devices",
      `${pciChildren.length} item${pciChildren.length === 1 ? "" : "s"}`,
      pci,
      pciChildren,
    ));
  }

  const usb = asRecord(source.usb);
  if (usb) {
    const usbChildren = parseVmHardwareUsbDevices(usb.raw);
    nodes.push(createVmHardwareTreeNode(
      vmHardwareNodeId("category", "usb"),
      "USB controllers and devices",
      usbChildren.length > 0 ? `${usbChildren.length} item${usbChildren.length === 1 ? "" : "s"}` : "no devices returned",
      usb,
      usbChildren,
    ));
  }

  const blockRoot = asRecord(source.block_devices);
  const blockRows = blockRoot ? asArray(blockRoot.blockdevices) : asArray(source.block_devices);
  const blockChildren = blockRows
    .map((device, index) => buildVmHardwareBlockDeviceNode(device, index))
    .filter((device): device is VmHardwareTreeNode => Boolean(device));
  if (blockRoot || blockChildren.length > 0) {
    nodes.push(createVmHardwareTreeNode(
      vmHardwareNodeId("category", "block"),
      "Disk drives",
      `${blockChildren.length} device${blockChildren.length === 1 ? "" : "s"}`,
      blockRoot ?? source.block_devices,
      blockChildren,
    ));
  }

  const networkRows = asArray(source.network_interfaces)
    .map(asRecord)
    .filter((entry): entry is Record<string, unknown> => Boolean(entry));
  if (networkRows.length > 0) {
    nodes.push(createVmHardwareTreeNode(
      vmHardwareNodeId("category", "network"),
      "Network adapters",
      `${networkRows.length} adapter${networkRows.length === 1 ? "" : "s"}`,
      source.network_interfaces,
      networkRows.map((adapter, index) => {
        const label = asString(adapter.name, `Network adapter ${index + 1}`);
        const meta = [asString(adapter.operstate), asString(adapter.driver), asString(adapter.speed_mbps) ? `${asString(adapter.speed_mbps)} Mbps` : ""]
          .filter(Boolean)
          .join(" · ");
        return createVmHardwareTreeNode(
          vmHardwareNodeId("network", index, label),
          label,
          meta,
          adapter,
        );
      }),
    ));
  }

  const moduleChildren = parseVmHardwareKernelModules(source.kernel_modules);
  if (moduleChildren.length > 0) {
    nodes.push(createVmHardwareTreeNode(
      vmHardwareNodeId("category", "modules"),
      "Kernel modules",
      moduleChildren[0]?.meta,
      source.kernel_modules,
      moduleChildren,
    ));
  }

  const commandStatus = asRecord(source.command_status);
  if (commandStatus && Object.keys(commandStatus).length > 0) {
    nodes.push(createVmHardwareTreeNode(
      vmHardwareNodeId("category", "command-status"),
      "Collector command status",
      `${Object.keys(commandStatus).length} command${Object.keys(commandStatus).length === 1 ? "" : "s"}`,
      commandStatus,
      Object.entries(commandStatus).map(([command, status]) => {
        const statusRecord = asRecord(status) ?? {};
        const ok = asBooleanValue(statusRecord.ok);
        return createVmHardwareTreeNode(
          vmHardwareNodeId("command-status", command),
          command,
          ok === null ? asString(statusRecord.exit_code, "status") : ok ? "ok" : "failed",
          status,
        );
      }),
    ));
  }

  return nodes;
}

function normalizeVmStatsSectionDefinition(raw: unknown): VmStatsSectionDefinition | null {
  const source = asRecord(raw);
  if (!source) {
    return null;
  }
  const id = asString(source.id);
  if (!id) {
    return null;
  }
  return {
    id,
    description: asString(source.description, id),
    collectors: asStringList(source.collectors),
    cadence: asString(source.cadence, "normal"),
  };
}

function normalizeVmSystemProfile(raw: unknown): VmSystemProfile | null {
  const source = asRecord(raw);
  if (!source) {
    return null;
  }
  const id = asString(source.id);
  if (!id) {
    return null;
  }
  const sshHost = asString(source.ssh_host);
  const dbHost = asString(source.db_host);
  const dbPort = asPositiveIntegerValue(source.db_port, 0);
  const sections = asArray(source.sections)
    .map(normalizeVmStatsSectionDefinition)
    .filter((section): section is VmStatsSectionDefinition => Boolean(section));
  return {
    id,
    name: asString(source.name, id),
    hostname: asString(source.ssh_host, asString(source.db_host, id)),
    provider: asString(source.provider, "VM"),
    region: asString(source.region, "Unknown"),
    role: asString(source.role, "Virtual Machine"),
    environment: asString(source.environment, "Production"),
    cpuCores: asPositiveIntegerValue(source.cpuCores, 0),
    memoryGb: asPositiveIntegerValue(source.memoryGb, 0),
    diskGb: asPositiveIntegerValue(source.diskGb, 0),
    critical: asBooleanValue(source.critical) ?? false,
    notes: asString(source.notes, sshHost || dbHost
      ? `SSH ${sshHost || "not configured"} · DB ${dbHost || "not configured"}${dbPort ? `:${dbPort}` : ""}`
      : asString(source.id, "No notes available.")),
    sshHost,
    dbHost,
    dbPort,
    sections,
  } as VmSystemProfile & {
    sshHost: string;
    dbHost: string;
    dbPort: number;
    sections: VmStatsSectionDefinition[];
  };
}

function firstVmStatsNumber(values: unknown[]): number | null {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string") {
      const normalized = value.trim().replace(/%$/, "");
      if (!normalized) {
        continue;
      }
      const parsed = Number(normalized);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return null;
}

function bytesToVmStatsGb(value: number | null): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return undefined;
  }
  return Number((value / 1024 ** 3).toFixed(2));
}

function getVmStatsCollectorPayload(source: Record<string, unknown>, collectorId: string): Record<string, unknown> | null {
  const collectors = [
    ...asArray(source.collectors),
    ...asArray(source.results),
  ];
  for (const entry of collectors) {
    const record = asRecord(entry);
    if (!record || asString(record.id) !== collectorId || asString(record.status, "ok") === "error") {
      continue;
    }
    return asRecord(record.payload);
  }
  return null;
}

function findVmStatsStorageSummary(storage: Record<string, unknown>): Record<string, unknown> | null {
  const directCandidates = [
    storage.summary,
    storage.root,
    storage.filesystem,
    storage.storage,
    storage.disk,
  ];
  for (const candidate of directCandidates) {
    const record = asRecord(candidate);
    if (record) {
      return record;
    }
  }

  const listCandidates = [
    ...asArray(storage.mountpoints),
    ...asArray(storage.filesystems),
    ...asArray(storage.mounts),
    ...asArray(storage.devices),
    ...asArray(storage.entries),
  ]
    .map(asRecord)
    .filter((record): record is Record<string, unknown> => Boolean(record));
  return listCandidates.find((record) => asString(record.mount, asString(record.mountpoint)) === "/")
    ?? listCandidates[0]
    ?? null;
}

function findVmStatsStorageInodeSummary(storage: Record<string, unknown>, mountpoint = "/"): Record<string, unknown> | null {
  const inodeCandidates = [
    ...asArray(storage.inode_usage),
    ...asArray(storage.inodeUsage),
    ...asArray(storage.inodes),
  ]
    .map(asRecord)
    .filter((record): record is Record<string, unknown> => Boolean(record));
  return inodeCandidates.find((record) => asString(record.mount, asString(record.mountpoint)) === mountpoint)
    ?? inodeCandidates.find((record) => asString(record.mount, asString(record.mountpoint)) === "/")
    ?? inodeCandidates[0]
    ?? null;
}

function normalizeVmStorageMount(rawMount: unknown, rawInode?: unknown): VmStorageMount | null {
  const mount = asRecord(rawMount);
  if (!mount) {
    return null;
  }
  const inode = asRecord(rawInode) ?? {};
  const mountpoint = asString(mount.mountpoint, asString(mount.mount));
  const filesystem = asString(mount.filesystem, asString(mount.device, mountpoint || "filesystem"));
  if (!mountpoint && !filesystem) {
    return null;
  }

  const sizeGb = firstVmStatsNumber([mount.sizeGb, mount.size_gb]);
  const usedGb = firstVmStatsNumber([mount.usedGb, mount.used_gb]);
  const availableGb = firstVmStatsNumber([mount.availableGb, mount.available_gb]);
  const sizeBytes = firstVmStatsNumber([mount.size_bytes, mount.sizeBytes, mount.total_bytes, mount.total]);
  const usedBytes = firstVmStatsNumber([mount.used_bytes, mount.usedBytes, mount.used]);
  const availableBytes = firstVmStatsNumber([mount.available_bytes, mount.availableBytes, mount.available, mount.free_bytes]);
  const bytesToGb = (bytes: number | null): number | undefined => {
    if (bytes === null || !Number.isFinite(bytes)) {
      return undefined;
    }
    return Math.round((bytes / 1_073_741_824) * 10) / 10;
  };
  const usedPercent = firstVmStatsNumber([
    mount.used_percent,
    mount.usedPercent,
    mount.storageUsedPercent,
    mount.storage_used_percent,
  ]);
  const inodePercent = firstVmStatsNumber([
    inode.inodes_used_percent,
    inode.inodesUsedPercent,
    inode.inode_used_percent,
    inode.inodeUsedPercent,
    mount.inodes_used_percent,
    mount.inode_used_percent,
  ]);
  const health = parseVmStatsStatus(asString(mount.health, asString(inode.inode_health, "healthy")));

  return {
    filesystem,
    mountpoint,
    sizeGb: sizeGb ?? bytesToGb(sizeBytes) ?? bytesToVmStatsGb(sizeBytes) ?? 0,
    usedGb: usedGb ?? bytesToGb(usedBytes) ?? bytesToVmStatsGb(usedBytes) ?? 0,
    availableGb: availableGb ?? bytesToGb(availableBytes) ?? bytesToVmStatsGb(availableBytes) ?? 0,
    usedPercent: clampNumber(usedPercent ?? 0, 0, 100),
    inodePercent: clampNumber(inodePercent ?? 0, 0, 100),
    health,
  };
}

function normalizeVmStorageInventoryMount(rawMount: unknown): VmStorageInventoryMount | null {
  const mount = asRecord(rawMount);
  if (!mount) {
    return null;
  }
  const mountpoint = asString(mount.mountpoint, asString(mount.target, asString(mount.mount)));
  if (!mountpoint) {
    return null;
  }
  const sizeBytes = firstVmStatsNumber([mount.size_bytes, mount.sizeBytes, mount.size]);
  const usedBytes = firstVmStatsNumber([mount.used_bytes, mount.usedBytes, mount.used]);
  const availableBytes = firstVmStatsNumber([mount.available_bytes, mount.availableBytes, mount.avail]);
  const usedPercent = firstVmStatsNumber([mount.used_percent, mount.usedPercent, mount["use%"]]);
  return {
    mountpoint,
    source: asString(mount.source, asString(mount.filesystem, "")),
    fstype: asString(mount.fstype, asString(mount.type, "")),
    options: asString(mount.options, ""),
    sizeGb: bytesToVmStatsGb(sizeBytes),
    usedGb: bytesToVmStatsGb(usedBytes),
    availableGb: bytesToVmStatsGb(availableBytes),
    usedPercent: usedPercent === null ? undefined : clampNumber(usedPercent, 0, 100),
  };
}

function buildVmStorageMounts(storage: Record<string, unknown>): VmStorageMount[] {
  const inodeRecords = asArray(storage.inode_usage)
    .map(asRecord)
    .filter((record): record is Record<string, unknown> => Boolean(record));
  const inodeByMount = new Map<string, Record<string, unknown>>();
  for (const inode of inodeRecords) {
    const mountpoint = asString(inode.mountpoint, asString(inode.mount));
    if (mountpoint) {
      inodeByMount.set(mountpoint, inode);
    }
  }

  return [
    ...asArray(storage.mountpoints),
    ...asArray(storage.filesystems),
    ...asArray(storage.mounts),
    ...asArray(storage.devices),
    ...asArray(storage.entries),
  ]
    .map((mount) => {
      const mountRecord = asRecord(mount);
      const mountpoint = asString(mountRecord?.mountpoint, asString(mountRecord?.mount));
      return normalizeVmStorageMount(mount, mountpoint ? inodeByMount.get(mountpoint) : undefined);
    })
    .filter((mount): mount is VmStorageMount => Boolean(mount));
}

function buildVmStorageInventory(storage: Record<string, unknown>): VmStorageInventoryMount[] {
  return [
    ...asArray(storage.all_mounts),
    ...asArray(storage.allMounts),
    ...asArray(storage.mount_inventory),
    ...asArray(storage.mountInventory),
  ]
    .map(normalizeVmStorageInventoryMount)
    .filter((mount): mount is VmStorageInventoryMount => Boolean(mount));
}

function deriveVmStatsStatusFromSnapshot(snapshot: VmStatsSnapshot): VmHealthState {
  const values = [
    snapshot.cpuPercent,
    snapshot.memoryPercent,
    snapshot.swapPercent,
    snapshot.storageUsedPercent,
    snapshot.storageInodePercent,
    snapshot.diskPercent,
  ].filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  const highest = values.length > 0 ? Math.max(...values) : 0;
  if (highest >= VM_STATS_HEALTH_CRITICAL_PERCENT) {
    return "critical";
  }
  if (highest >= VM_STATS_HEALTH_WARNING_PERCENT) {
    return "warning";
  }
  return "healthy";
}

function buildVmStatsSnapshotFromActionResult(source: Record<string, unknown>, systemId: string): VmStatsSnapshot | null {
  const hasCollectors = asArray(source.collectors).length > 0 || asArray(source.results).length > 0;
  if (!hasCollectors) {
    return null;
  }

  const quick = getVmStatsCollectorPayload(source, "quick");
  const system = getVmStatsCollectorPayload(source, "system") ?? asRecord(quick?.system) ?? quick;
  const network = getVmStatsCollectorPayload(source, "network") ?? asRecord(quick?.network);
  const storage = getVmStatsCollectorPayload(source, "storage") ?? asRecord(quick?.storage);
  const processes = getVmStatsCollectorPayload(source, "processes");
  const services = getVmStatsCollectorPayload(source, "services");
  const hardware = getVmStatsCollectorPayload(source, "hardware");
  const ports = getVmStatsCollectorPayload(source, "ports");
  const sessions = getVmStatsCollectorPayload(source, "sessions");
  const logs = getVmStatsCollectorPayload(source, "service_logs");
  const logFiles = getVmStatsCollectorPayload(source, "log_files");
  const snapshot: VmStatsSnapshot = {
    system_id: systemId,
    systemId,
    ran_at: asString(source.ran_at, nowStamp()),
    collectedAt: asString(source.ran_at, nowStamp()),
  };

  if (system) {
    const memory = asRecord(system.memory) ?? {};
    const load = asRecord(system.load) ?? {};
    const cpuPercent = firstVmStatsNumber([system.cpuPercent, system.cpu_percent]);
    const memoryPercent = firstVmStatsNumber([memory.used_percent, memory.usedPercent, system.memoryPercent]);
    const swapPercent = firstVmStatsNumber([memory.swap_used_percent, memory.swapUsedPercent, system.swapPercent]);
    const swapTotalBytes = firstVmStatsNumber([memory.swap_total_bytes, memory.swapTotalBytes]);
    const loadAverage = firstVmStatsNumber([load.load_1m, load.loadAverage, system.loadAverage]);
    if (cpuPercent !== null) snapshot.cpuPercent = clampNumber(cpuPercent, 0, 100);
    if (memoryPercent !== null) snapshot.memoryPercent = clampNumber(memoryPercent, 0, 100);
    if (swapPercent !== null) snapshot.swapPercent = clampNumber(swapPercent, 0, 100);
    if (swapTotalBytes !== null) snapshot.swapTotalGb = bytesToVmStatsGb(swapTotalBytes) ?? 0;
    if (loadAverage !== null) snapshot.loadAverage = Math.max(0, loadAverage);
    const uptimeHours = firstVmStatsNumber([system.uptimeHours, system.uptime_hours]);
    const uptimeSeconds = firstVmStatsNumber([system.uptimeSeconds, system.uptime_seconds]);
    if (uptimeHours !== null) snapshot.uptimeHours = Math.max(0, uptimeHours);
    if (uptimeHours === null && uptimeSeconds !== null) snapshot.uptimeHours = Math.max(0, uptimeSeconds / 3600);
  }

  if (network) {
    const networkIn = firstVmStatsNumber([network.network_in_mbps, network.networkInMbps, network.in_mbps]);
    const networkOut = firstVmStatsNumber([network.network_out_mbps, network.networkOutMbps, network.out_mbps]);
    if (networkIn !== null) snapshot.networkInMbps = Math.max(0, networkIn);
    if (networkOut !== null) snapshot.networkOutMbps = Math.max(0, networkOut);
  }

  if (storage) {
    const storageMounts = buildVmStorageMounts(storage);
    const storageInventory = buildVmStorageInventory(storage);
    if (storageMounts.length > 0) {
      snapshot.storageMounts = storageMounts;
    }
    if (storageInventory.length > 0) {
      snapshot.storageInventory = storageInventory;
    }
    const summary = findVmStatsStorageSummary(storage) ?? storage;
    const summaryMountpoint = asString(summary.mountpoint, asString(summary.mount, "/"));
    const inodeSummary = findVmStatsStorageInodeSummary(storage, summaryMountpoint) ?? summary;
    const storageUsedPercent = firstVmStatsNumber([
      summary.storageUsedPercent,
      summary.storage_used_percent,
      summary.used_percent,
      summary.use_percent,
      summary.percent_used,
    ]);
    const storageInodePercent = firstVmStatsNumber([
      inodeSummary.storageInodePercent,
      inodeSummary.storage_inode_percent,
      inodeSummary.inode_used_percent,
      inodeSummary.inodes_used_percent,
      summary.storageInodePercent,
      summary.storage_inode_percent,
      summary.inode_used_percent,
      summary.inodes_used_percent,
    ]);
    const storageUsedBytes = firstVmStatsNumber([
      summary.storageUsedBytes,
      summary.storage_used_bytes,
      summary.used_bytes,
      summary.used,
    ]);
    const storageTotalBytes = firstVmStatsNumber([
      summary.storageTotalBytes,
      summary.storage_total_bytes,
      summary.size_bytes,
      summary.sizeBytes,
      summary.total_bytes,
      summary.size,
      summary.total,
    ]);
    if (storageUsedPercent !== null) {
      snapshot.storageUsedPercent = clampNumber(storageUsedPercent, 0, 100);
      snapshot.diskPercent = snapshot.storageUsedPercent;
    }
    if (storageInodePercent !== null) snapshot.storageInodePercent = clampNumber(storageInodePercent, 0, 100);
    const storageUsedGb = bytesToVmStatsGb(storageUsedBytes);
    const storageTotalGb = bytesToVmStatsGb(storageTotalBytes);
    if (storageUsedGb !== undefined) snapshot.storageUsedGb = storageUsedGb;
    if (storageTotalGb !== undefined) snapshot.storageTotalGb = storageTotalGb;
  }

  if (processes) {
    const processList = asArray(processes.processes)
      .map(normalizeVmProcess)
      .filter((process): process is VmProcessInfo => Boolean(process));
    snapshot.processCount = asPositiveIntegerValue(processes.count, processList.length);
    snapshot.processes = processList;
  }

  if (services) {
    snapshot.services = asArray(services.services).map((service) => {
      const record = asRecord(service) ?? {};
      const normalized = normalizeVmService({
        id: asString(record.id, asString(record.name, createId("svc"))),
        name: asString(record.name, asString(record.id, "service")),
        status: normalizeVmServiceStatus(asString(record.status, asString(record.active_state, "running"))),
        pid: asPositiveIntegerValue(record.pid, 0),
        command: asString(record.command, asString(record.description)),
        description: asString(record.description),
      });
      return normalized;
    }).filter((service): service is VmSystemService => Boolean(service));
  }

  if (hardware) {
    snapshot.hardware = hardware;
  }

  if (ports) {
    snapshot.listeningPorts = asArray(ports.listeners).flatMap((listener) => {
      const record = asRecord(listener) ?? {};
      const local = asRecord(record.local) ?? {};
      const peer = asRecord(record.peer) ?? {};
      const rawProtocol = asString(record.protocol, "tcp").toLowerCase();
      const protocol = rawProtocol === "udp" ? "udp" : rawProtocol === "tcp" ? "tcp" : "";
      if (!protocol) {
        return [];
      }
      const localPort = Math.max(0, Math.trunc(firstVmStatsNumber([local.port]) ?? 0));
      const peerPort = Math.max(0, Math.trunc(firstVmStatsNumber([peer.port]) ?? 0));
      const port = localPort || peerPort;
      if (!port) {
        return [];
      }
      const localAddress = localPort
        ? asString(local.host, "0.0.0.0")
        : asString(peer.host, asString(local.host, "0.0.0.0"));
      const processRows = asArray(record.processes);
      const rowSources = processRows.length > 0 ? processRows : [null];
      return rowSources.map((process) => {
        const processRecord = asRecord(process) ?? {};
        return {
          protocol,
          localAddress,
          port,
          processName: asString(processRecord.name, asString(processRecord.command, processRows.length > 0 ? "process" : "unreported")),
          pid: Math.max(0, Math.trunc(firstVmStatsNumber([processRecord.pid]) ?? 0)),
          serviceId: "",
          description: asString(record.description, processRows.length > 0 ? "" : "No owning process returned by listener collector."),
        };
      });
    });
  }

  if (sessions) {
    const db = asRecord(sessions.db) ?? {};
    const dbSummary = asRecord(db.summary) ?? {};
    const ssh = asRecord(sessions.ssh) ?? {};
    snapshot.dbSessions = asPositiveIntegerValue(dbSummary.total, 0);
    snapshot.sshSessions = asPositiveIntegerValue(
      ssh.ssh_connections,
      asPositiveIntegerValue(ssh.sshConnections, asArray(ssh.users).length),
    );
  }

  if (logs) {
    const service = asString(logs.service);
    if (service) {
      snapshot.serviceLogs = {
        [service]: asArray(logs.logs).map(normalizeVmServiceLogLine),
      };
    }
  }

  if (logFiles) {
    const files = asArray(logFiles.files)
      .map(normalizeVmLogFile)
      .filter((file): file is VmLogFile => Boolean(file));
    if (files.length > 0) {
      snapshot.logFiles = files;
    }
    const file = asString(logFiles.file);
    if (file) {
      snapshot.logFileContents = {
        [file]: asArray(logFiles.logs).map(normalizeVmServiceLogLine),
      };
    }
  }

  snapshot.status = deriveVmStatsStatusFromSnapshot(snapshot);
  return snapshot;
}

function mergeVmStatsSnapshotWithActionResult(
  snapshot: VmStatsSnapshot,
  source: Record<string, unknown> | null,
  systemId: string,
): VmStatsSnapshot {
  if (!source) {
    return snapshot;
  }
  const fallback = buildVmStatsSnapshotFromActionResult(source, systemId);
  if (!fallback) {
    return snapshot;
  }
  const merged: VmStatsSnapshot = {
    ...fallback,
    ...snapshot,
  };
  if (asArray(snapshot.listeningPorts).length === 0 && asArray(fallback.listeningPorts).length > 0) {
    merged.listeningPorts = fallback.listeningPorts;
  }
  if (asArray(snapshot.storageMounts).length === 0 && asArray(fallback.storageMounts).length > 0) {
    merged.storageMounts = fallback.storageMounts;
  }
  if (asArray(snapshot.storageInventory).length === 0 && asArray(fallback.storageInventory).length > 0) {
    merged.storageInventory = fallback.storageInventory;
  }
  if (asArray(snapshot.services).length === 0 && asArray(fallback.services).length > 0) {
    merged.services = fallback.services;
  }
  if (asArray(snapshot.processes).length === 0 && asArray(fallback.processes).length > 0) {
    merged.processes = fallback.processes;
  }
  if (!normalizeVmHardwareInfo(snapshot.hardware) && normalizeVmHardwareInfo(fallback.hardware)) {
    merged.hardware = fallback.hardware;
  }
  if (!snapshot.sshSessions && fallback.sshSessions) {
    merged.sshSessions = fallback.sshSessions;
  }
  if (!snapshot.dbSessions && fallback.dbSessions) {
    merged.dbSessions = fallback.dbSessions;
  }
  if (asArray(snapshot.logFiles).length === 0 && asArray(fallback.logFiles).length > 0) {
    merged.logFiles = fallback.logFiles;
  }
  if (Object.keys(asRecord(snapshot.logFileContents) ?? {}).length === 0 && Object.keys(asRecord(fallback.logFileContents) ?? {}).length > 0) {
    merged.logFileContents = fallback.logFileContents;
  }
  return merged;
}

function normalizeVmStatsSnapshot(snapshot: VmStatsSnapshot, systemIdFallback: string): VmSystemStats {
  const snapshotRecord = snapshot as Record<string, unknown>;
  const status = parseVmStatsStatus(snapshot.status);
  const statusPercent = (() => {
    if (typeof snapshot.storageUsedPercent === "number") {
      return snapshot.storageUsedPercent;
    }
    if (typeof snapshot.cpuPercent === "number" && typeof snapshot.memoryPercent === "number") {
      const maxUsage = Math.max(snapshot.cpuPercent, snapshot.memoryPercent);
      if (Number.isFinite(maxUsage)) {
        return maxUsage;
      }
    }
    return parseVmHealthFromPercent(VM_STATS_DEFAULT_STATUSES.has(status) ? 70 : 20);
  })();

  const targetStorageTotal = firstVmStatsNumber([snapshot.storageTotalGb, snapshotRecord.storage_total_gb]);
  const targetStorageUsed = firstVmStatsNumber([snapshot.storageUsedGb, snapshotRecord.storage_used_gb]);
  const storageUsedPercentSource = firstVmStatsNumber([
    snapshot.storageUsedPercent,
    snapshotRecord.storage_used_percent,
    snapshotRecord.used_percent,
    snapshotRecord.percent_used,
  ]);
  const storageUsedPercent = Number.isFinite(storageUsedPercentSource as number)
    ? storageUsedPercentSource as number
    : targetStorageTotal && targetStorageUsed !== null && targetStorageTotal > 0
      ? clampNumber((targetStorageUsed / targetStorageTotal) * 100, 0, 100)
      : asNumberValue(snapshot.storageUsedPercent, 0);
  const uptimeHours = Math.max(0, asNumberValue(snapshot.uptimeHours, 0));
  const cpuPercent = firstVmStatsNumber([snapshot.cpuPercent, snapshotRecord.cpu_percent]);
  const loadAverage = firstVmStatsNumber([snapshot.loadAverage, snapshotRecord.load_average, snapshotRecord.load_1m]);
  const memoryPercent = firstVmStatsNumber([snapshot.memoryPercent, snapshotRecord.memory_percent, snapshotRecord.memory_used_percent]);
  const swapPercent = firstVmStatsNumber([snapshot.swapPercent, snapshotRecord.swap_percent, snapshotRecord.swap_used_percent]);
  const swapTotalGb = firstVmStatsNumber([snapshot.swapTotalGb, snapshotRecord.swap_total_gb]);
  const diskPercent = firstVmStatsNumber([snapshot.diskPercent, snapshotRecord.disk_percent]);
  const storageInodePercent = firstVmStatsNumber([snapshot.storageInodePercent, snapshotRecord.storage_inode_percent, snapshotRecord.inode_used_percent]);
  const processList = asArray(snapshot.processes)
    .map(normalizeVmProcess)
    .filter((process): process is VmProcessInfo => Boolean(process));

  const serviceLogsRecord = asRecord(snapshot.serviceLogs) ?? {};
  const serviceLogs: Record<string, VmServiceLogLine[]> = {};
  Object.entries(serviceLogsRecord).forEach(([serviceId, rawEntries]) => {
    const entries = asArray(rawEntries)
      .map((entry) => normalizeVmServiceLogLine(entry));
    serviceLogs[asString(serviceId, createId("svc"))] = entries;
  });
  const logFileContentsRecord = asRecord(snapshot.logFileContents) ?? {};
  const logFileContents: Record<string, VmServiceLogLine[]> = {};
  Object.entries(logFileContentsRecord).forEach(([filePath, rawEntries]) => {
    const path = asString(filePath);
    if (!path) {
      return;
    }
    logFileContents[path] = asArray(rawEntries).map((entry) => normalizeVmServiceLogLine(entry));
  });

  return {
    systemId: asString(snapshot.systemId, asString(snapshot.system_id, systemIdFallback)),
    collectedAt: asString(snapshot.collectedAt, nowStamp()),
    status: status === "healthy" && statusPercent >= VM_STATS_HEALTH_CRITICAL_PERCENT
      ? "critical"
      : status === "healthy" && statusPercent >= VM_STATS_HEALTH_WARNING_PERCENT
        ? "warning"
        : status,
    cpuPercent: clampNumber(cpuPercent ?? 0, 0, 100),
    loadAverage: clampNumber(loadAverage ?? 0, 0, Number.MAX_SAFE_INTEGER),
    memoryPercent: clampNumber(memoryPercent ?? 0, 0, 100),
    swapPercent: clampNumber(swapPercent ?? 0, 0, 100),
    swapTotalGb: swapTotalGb ?? undefined,
    diskPercent: clampNumber(diskPercent ?? storageUsedPercent ?? 0, 0, 100),
    networkInMbps: Math.max(0, asNumberValue(snapshot.networkInMbps, 0)),
    networkOutMbps: Math.max(0, asNumberValue(snapshot.networkOutMbps, 0)),
    storageUsedGb: asNumberValue(snapshot.storageUsedGb, 0),
    storageTotalGb: Math.max(0, asNumberValue(snapshot.storageTotalGb, 0)),
    storageUsedPercent: clampNumber(asNumberValue(storageUsedPercent, 0), 0, 100),
    storageInodePercent: clampNumber(storageInodePercent ?? 0, 0, 100),
    dbSessions: asPositiveIntegerValue(snapshot.dbSessions, 0),
    sshSessions: asPositiveIntegerValue(snapshot.sshSessions, 0),
    processCount: asPositiveIntegerValue(snapshot.processCount, 0),
    processes: processList,
    storageMounts: asArray(snapshot.storageMounts).map(normalizeVmStorageMount).filter((entry): entry is VmStorageMount => Boolean(entry)),
    storageInventory: asArray(snapshot.storageInventory)
      .map(normalizeVmStorageInventoryMount)
      .filter((entry): entry is VmStorageInventoryMount => Boolean(entry)),
    hardware: normalizeVmHardwareInfo(snapshot.hardware),
    services: asArray(snapshot.services).map(normalizeVmService).filter((entry): entry is VmSystemService => Boolean(entry)),
    listeningPorts: asArray(snapshot.listeningPorts)
      .map(normalizeVmListeningPort)
      .slice(0, VM_STATS_MAX_PORT_LISTENERS),
    logFiles: asArray(snapshot.logFiles).map(normalizeVmLogFile).filter((entry): entry is VmLogFile => Boolean(entry)),
    logFileContents,
    serviceLogs,
    uptimeHours,
  };
}

function withVmStatsLoadedSections(stats: VmSystemStats, sections: string[]): VmSystemStats {
  (stats as unknown as Record<string, unknown>).loadedSections = dedupePreserveOrder(sections);
  return stats;
}

function getVmStatsLoadedSections(snapshot: VmSystemStats | null): string[] {
  if (!snapshot) {
    return [];
  }
  return asStringList((snapshot as unknown as Record<string, unknown>).loadedSections);
}

function hasVmStatsLoadedSection(snapshot: VmSystemStats | null, section: string): boolean {
  if (!snapshot) {
    return false;
  }
  const loadedSections = getVmStatsLoadedSections(snapshot);
  if (loadedSections.length === 0 || loadedSections.includes("all")) {
    return true;
  }
  const normalized = section.toLowerCase();
  return loadedSections.some((entry) => entry.toLowerCase() === normalized);
}

function getVmStatsMergeSections(snapshot: VmSystemStats): string[] {
  return dedupePreserveOrder(
    getVmStatsLoadedSections(snapshot)
      .map((section) => section.split(":")[0]?.toLowerCase() ?? "")
      .filter((section) => section.length > 0),
  );
}

type VmStatsSectionSnapshotResult = {
  section: string;
  snapshot: VmStatsSnapshot;
};

type VmStatsSectionRequest = {
  key: string;
  section: string;
  input?: Record<string, unknown>;
};

function buildVmStatsSectionRequests(sections: string[]): VmStatsSectionRequest[] {
  return sections.flatMap((section) => {
    const normalizedSection = section.toLowerCase();
    if (normalizedSection === "services") {
      return [{
        key: section,
        section,
        input: { state: systemStatusServiceStateFilter },
      }];
    }
    if (normalizedSection === "hardware") {
      return [{
        key: section,
        section,
        input: { hardware_raw: false },
      }];
    }
    if (normalizedSection === VM_STATS_LOGS_SECTION) {
      return [{
        key: section,
        section,
        input: { range: systemStatusLogRange },
      }];
    }
    if (section.toLowerCase() !== "sessions") {
      return [{
        key: section,
        section,
      }];
    }
    return [
      {
        key: "sessions:db",
        section: "sessions",
        input: { detail: "summary", limit: 1, scope: "db" },
      },
      {
        key: "sessions:ssh",
        section: "sessions",
        input: { scope: "ssh" },
      },
    ];
  });
}

function isVmStatsHardwareRequest(sections: string | undefined, extraInput?: Record<string, unknown>): boolean {
  const normalizedSections = sections === undefined
    ? normalizeVmStatsSections(vmStatsConfig.sections, vmStatsConfig.sections)
    : normalizeVmStatsSections(sections, "");
  const sectionList = splitVmStatsSections(normalizedSections);
  return sectionList.some((section) => {
    const normalized = section.toLowerCase();
    return normalized === "hardware" || normalized === "all";
  }) || Object.prototype.hasOwnProperty.call(extraInput ?? {}, "hardware_raw");
}

function hasVmStatsHardwarePayload(snapshot: VmStatsSnapshot): boolean {
  return Boolean(normalizeVmHardwareInfo(snapshot.hardware));
}

function getVmStatsStatusFromMessage(message: string): number | null {
  const match = message.match(/\b(?:http|status|upstream)[^\d]*(\d{3})\b/i);
  if (!match?.[1]) {
    return null;
  }
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function isRetryableVmStatsHardwareError(error: unknown): boolean {
  const status = getHttpStatusFromError(error);
  if (status !== null) {
    return status === 408 || status === 409 || status === 425 || status === 429 || status >= 500;
  }

  const message = error instanceof Error ? error.message : String(error);
  const messageStatus = getVmStatsStatusFromMessage(message);
  if (messageStatus !== null) {
    return messageStatus === 408 || messageStatus === 409 || messageStatus === 425 || messageStatus === 429 || messageStatus >= 500;
  }

  return /timed?\s*out|timeout|network|failed to fetch|load failed|temporar|econnreset|socket|payload without snapshot|empty payload|hardware inventory was not returned/i.test(message);
}

function waitForVmStatsRetry(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });
}

function assignVmStatsSnapshotFields(
  target: VmStatsSnapshot,
  source: VmStatsSnapshot,
  fields: Array<keyof VmStatsSnapshot>,
): void {
  const targetRecord = target as Record<string, unknown>;
  const sourceRecord = source as Record<string, unknown>;
  for (const field of fields) {
    if (field in source) {
      targetRecord[field] = sourceRecord[field];
    }
  }
}

function mergeVmStatsSectionSnapshots(systemId: string, parts: VmStatsSectionSnapshotResult[]): VmStatsSnapshot {
  const merged: VmStatsSnapshot = {
    system_id: systemId,
    systemId,
  };

  for (const part of parts) {
    const section = part.section.toLowerCase();
    const snapshot = part.snapshot;

    assignVmStatsSnapshotFields(merged, snapshot, [
      "system_id",
      "systemId",
      "ran_at",
      "collectedAt",
    ]);

    if (section === "quick") {
      assignVmStatsSnapshotFields(merged, snapshot, [
        "status",
        "cpuPercent",
        "loadAverage",
        "memoryPercent",
        "swapPercent",
        "swapTotalGb",
        "diskPercent",
        "networkInMbps",
        "networkOutMbps",
        "uptimeHours",
      ]);
      continue;
    }

    if (section === "storage") {
      assignVmStatsSnapshotFields(merged, snapshot, [
        "diskPercent",
        "storageUsedGb",
        "storageTotalGb",
        "storageUsedPercent",
        "storageInodePercent",
        "storageMounts",
        "storageInventory",
      ]);
      continue;
    }

    if (section === "processes") {
      assignVmStatsSnapshotFields(merged, snapshot, ["processCount", "processes"]);
      continue;
    }

    if (section === "sessions") {
      assignVmStatsSnapshotFields(merged, snapshot, ["dbSessions", "sshSessions"]);
      continue;
    }

    if (section === "sessions:db") {
      assignVmStatsSnapshotFields(merged, snapshot, ["dbSessions"]);
      continue;
    }

    if (section === "sessions:ssh") {
      assignVmStatsSnapshotFields(merged, snapshot, ["sshSessions"]);
      continue;
    }

    if (section === "services") {
      assignVmStatsSnapshotFields(merged, snapshot, ["services"]);
      continue;
    }

    if (section === "hardware") {
      assignVmStatsSnapshotFields(merged, snapshot, ["hardware"]);
      continue;
    }

    if (section === "ports") {
      assignVmStatsSnapshotFields(merged, snapshot, ["listeningPorts"]);
      continue;
    }

    if (section === VM_STATS_LOGS_SECTION) {
      if (snapshot.serviceLogs) {
        merged.serviceLogs = {
          ...(merged.serviceLogs ?? {}),
          ...snapshot.serviceLogs,
        };
      }
      if (snapshot.logFileContents) {
        merged.logFileContents = {
          ...(merged.logFileContents ?? {}),
          ...snapshot.logFileContents,
        };
      }
      if (snapshot.logFiles) {
        merged.logFiles = snapshot.logFiles;
      }
      continue;
    }

    Object.assign(merged, snapshot);
  }

  return merged;
}

async function fetchVmStatsSnapshotViaGraphQLSingle(
  systemId: string,
  sections?: string,
  suppliedHeaders?: Headers,
  suppliedEndpoint?: string,
  extraInput?: Record<string, unknown>,
): Promise<VmStatsSnapshot> {
  const headers = suppliedHeaders ?? await buildVmStatsHeaders(true);
  const endpoint = suppliedEndpoint ?? resolveVmStatsGraphQLEndpoint();
  const normalizedSections = sections === undefined
    ? normalizeVmStatsSections(vmStatsConfig.sections, vmStatsConfig.sections)
    : normalizeVmStatsSections(sections, "");
  const actionInput = normalizedSections
    ? {
      ...(extraInput ?? {}),
      sections: normalizedSections,
      system_id: systemId,
    }
    : {
      ...(extraInput ?? {}),
      system_id: systemId,
    };

  const actionPayload = {
    input: actionInput,
  };

  const actionCandidates = getVmStatsActionNameCandidates();
  let lastErrorMessage = "VM stats GraphQL action request failed.";
  let missingFieldErrorSeen = false;

  for (const actionName of actionCandidates) {
    try {
      const payload = {
        query: `mutation VmStatsAction($input: json!) { ${VM_STATS_GRAPHQL_MUTATION_FIELD}: ${actionName}(input: $input) }`,
        variables: actionPayload,
      };

      const responsePayload = await requestVmStatsJson<GraphQLEnvelope<{ vmStatsAction?: unknown }>>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
        headers,
      });

      const graphQLErrors = responsePayload.errors;
      if (Array.isArray(graphQLErrors) && graphQLErrors.length > 0) {
        const graphQLEntries = graphQLErrors.filter((entry): entry is GraphQLErrorPayload => typeof entry?.message === "string");
        const messageCandidates = graphQLEntries
          .map((entry) => entry.message!.trim())
          .filter((entry) => entry.length > 0);
        const resolvedMessage = messageCandidates[0] ?? "GraphQL action returned an unknown error.";
        lastErrorMessage = resolvedMessage;
        if (isVmStatsActionMissingFieldError(resolvedMessage, actionName) || isVmStatsActionMissingFieldError(resolvedMessage, VM_STATS_GRAPHQL_MUTATION_FIELD)) {
          missingFieldErrorSeen = true;
          continue;
        }
        const primaryGraphQLError = graphQLEntries[0];
        if (shouldRetryVmStatsWithoutLogsSection(normalizedSections, resolvedMessage, primaryGraphQLError)) {
          const reducedSections = stripVmStatsSection(normalizedSections, VM_STATS_LOGS_SECTION);
          if (reducedSections !== normalizedSections) {
            return fetchVmStatsSnapshotViaGraphQLSingle(systemId, reducedSections, headers, endpoint, extraInput);
          }
        }
        throw new Error(resolvedMessage);
      }

      const actionResult = responsePayload.data?.[VM_STATS_GRAPHQL_MUTATION_FIELD];
      if (!actionResult) {
        const message = `GraphQL response for ${actionName} did not return ${VM_STATS_GRAPHQL_MUTATION_FIELD}.`;
        lastErrorMessage = message;
        missingFieldErrorSeen = true;
        continue;
      }

      const resolved = asRecord(actionResult);
      const snapshot = asRecord(resolved?.snapshot) as VmStatsSnapshot;
      if (!snapshot) {
        const fallbackSnapshot = resolved ? buildVmStatsSnapshotFromActionResult(resolved, systemId) : null;
        if (fallbackSnapshot) {
          discoveredVmStatsHasuraActionName = actionName;
          return fallbackSnapshot;
        }
        lastErrorMessage = `GraphQL action ${actionName} returned payload without snapshot.`;
        throw new Error(lastErrorMessage);
      }

      discoveredVmStatsHasuraActionName = actionName;
      return mergeVmStatsSnapshotWithActionResult(snapshot as VmStatsSnapshot, resolved, systemId);
    } catch (error) {
      if (error instanceof Error) {
        lastErrorMessage = error.message;
      }
      if (isVmStatsActionMissingFieldError(lastErrorMessage, actionName)) {
        missingFieldErrorSeen = true;
        continue;
      }
      markVmStatsGraphqlActionUnavailable(lastErrorMessage);
      break;
    }
  }

  if (missingFieldErrorSeen) {
    try {
      const discoveredName = await discoverVmStatsActionName(headers, endpoint);
      if (discoveredName && !actionCandidates.includes(discoveredName)) {
        const payload = {
          query: `mutation VmStatsAction($input: json!) { ${VM_STATS_GRAPHQL_MUTATION_FIELD}: ${discoveredName}(input: $input) }`,
          variables: actionPayload,
        };
        const responsePayload = await requestVmStatsJson<GraphQLEnvelope<{ vmStatsAction?: unknown }>>(endpoint, {
          method: "POST",
          body: JSON.stringify(payload),
          headers,
        });
        if (Array.isArray(responsePayload.errors) && responsePayload.errors.length > 0) {
          const discoveredEntries = responsePayload.errors.filter(
            (entry): entry is GraphQLErrorPayload => typeof entry?.message === "string",
          );
          const discoveredMessages = discoveredEntries
            .map((entry) => entry.message!.trim())
            .filter((entry) => entry.length > 0);
          lastErrorMessage = discoveredMessages[0] ?? "GraphQL action returned an unknown error.";
          const discoveredPrimaryError = discoveredEntries[0];
          if (shouldRetryVmStatsWithoutLogsSection(normalizedSections, lastErrorMessage, discoveredPrimaryError)) {
            const reducedSections = stripVmStatsSection(normalizedSections, VM_STATS_LOGS_SECTION);
            if (reducedSections !== normalizedSections) {
              return fetchVmStatsSnapshotViaGraphQLSingle(systemId, reducedSections, headers, endpoint, extraInput);
            }
          }
          throw new Error(lastErrorMessage);
        }

        const actionResult = responsePayload.data?.[VM_STATS_GRAPHQL_MUTATION_FIELD];
        if (!actionResult) {
          throw new Error(`Discovered GraphQL action ${discoveredName} returned empty payload.`);
        }
        const resolved = asRecord(actionResult);
        const snapshot = asRecord(resolved?.snapshot) as VmStatsSnapshot;
        if (!snapshot) {
          const fallbackSnapshot = resolved ? buildVmStatsSnapshotFromActionResult(resolved, systemId) : null;
          if (fallbackSnapshot) {
            return fallbackSnapshot;
          }
          throw new Error(`Discovered GraphQL action ${discoveredName} returned payload without snapshot.`);
        }
        return mergeVmStatsSnapshotWithActionResult(snapshot as VmStatsSnapshot, resolved, systemId);
      }
    } catch (error) {
      if (error instanceof Error) {
        lastErrorMessage = error.message;
      }
      markVmStatsGraphqlActionUnavailable(lastErrorMessage);
    }
    if (missingFieldErrorSeen) {
      disableVmStatsGraphql("GraphQL action discovery returned no usable action for vm stats.");
    }
  }

  throw new Error(lastErrorMessage);
}

async function fetchVmStatsSnapshotViaGraphQLSingleWithRetry(
  systemId: string,
  sections?: string,
  suppliedHeaders?: Headers,
  suppliedEndpoint?: string,
  extraInput?: Record<string, unknown>,
): Promise<VmStatsSnapshot> {
  const isHardwareRequest = isVmStatsHardwareRequest(sections, extraInput);
  const maxAttempts = isHardwareRequest ? VM_STATS_HARDWARE_REQUEST_ATTEMPTS : 1;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const snapshot = await fetchVmStatsSnapshotViaGraphQLSingle(systemId, sections, suppliedHeaders, suppliedEndpoint, extraInput);
      if (isHardwareRequest && !hasVmStatsHardwarePayload(snapshot)) {
        throw new Error("Hardware inventory was not returned by vm stats response.");
      }
      return snapshot;
    } catch (error) {
      lastError = error;
      const canRetry = isHardwareRequest
        && attempt < maxAttempts
        && isRetryableVmStatsHardwareError(error);
      if (!canRetry) {
        throw error;
      }
      await waitForVmStatsRetry(VM_STATS_HARDWARE_RETRY_DELAY_MS * attempt);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("VM stats hardware request failed.");
}

async function fetchVmStatsViaGraphQL(
  systemId: string,
  sections?: string,
): Promise<VmSystemStats> {
  const headers = await buildVmStatsHeaders(true);
  const endpoint = resolveVmStatsGraphQLEndpoint();
  const normalizedSections = sections === undefined
    ? normalizeVmStatsSections(vmStatsConfig.sections, vmStatsConfig.sections)
    : normalizeVmStatsSections(sections, "");
  const sectionList = splitVmStatsSections(normalizedSections);
  const sectionRequests = buildVmStatsSectionRequests(sectionList);
  const shouldSplitSections =
    sectionRequests.length > 1 && !sectionList.some((section) => section.toLowerCase() === "all");

  if (!shouldSplitSections) {
    const singleInput = sectionRequests.length === 1 ? sectionRequests[0]?.input : undefined;
    const snapshot = await fetchVmStatsSnapshotViaGraphQLSingleWithRetry(systemId, normalizedSections, headers, endpoint, singleInput);
    return withVmStatsLoadedSections(
      normalizeVmStatsSnapshot(snapshot, systemId),
      sectionList.length > 0 ? sectionList : [normalizedSections].filter(Boolean),
    );
  }

  const partialSnapshots = new Map<string, VmStatsSnapshot>();
  const buildOrderedSnapshotParts = (): VmStatsSectionSnapshotResult[] => sectionRequests
    .filter((request) => partialSnapshots.has(request.key))
    .map((request) => ({
      section: request.key,
      snapshot: partialSnapshots.get(request.key) as VmStatsSnapshot,
    }));
  const settled = await Promise.all(
    sectionRequests
      .map(async (request) => {
        const value = {
          section: request.key,
          snapshot: await fetchVmStatsSnapshotViaGraphQLSingleWithRetry(
            systemId,
            request.section,
            headers,
            endpoint,
            request.input,
          ),
        };
        partialSnapshots.set(request.key, value.snapshot);
        return {
          status: "fulfilled" as const,
          value,
        };
      })
      .map((request) => request.catch((reason: unknown) => ({
        status: "rejected" as const,
        reason,
      }))),
  );
  const snapshots: VmStatsSectionSnapshotResult[] = [];
  const sectionErrors: string[] = [];

  for (let index = 0; index < settled.length; index += 1) {
    const result = settled[index];
    const section = sectionRequests[index]?.key ?? "unknown";

    if (result.status === "fulfilled") {
      snapshots.push(result.value);
      continue;
    }

    const message = result.reason instanceof Error ? result.reason.message : String(result.reason);
    sectionErrors.push(`${section}: ${message}`);
  }

  if (snapshots.length === 0) {
    throw new Error(sectionErrors[0] || "Unable to load system stats via GraphQL");
  }

  return withVmStatsLoadedSections(
    normalizeVmStatsSnapshot(mergeVmStatsSectionSnapshots(systemId, snapshots), systemId),
    snapshots.map((part) => part.section),
  );
}

async function listVmStatsSystemsViaGraphQL(): Promise<VmSystemProfile[]> {
  const headers = await buildVmStatsHeaders(true);
  const endpoint = resolveVmStatsGraphQLEndpoint();

  const actionPayload = {
    input: {
      action: "systems",
    },
  };

  const actionCandidates = getVmStatsActionNameCandidates();
  let lastErrorMessage = "VM stats GraphQL systems action request failed.";
  let missingFieldErrorSeen = false;

  for (const actionName of actionCandidates) {
    try {
      const payload = {
        query: `mutation VmStatsAction($input: json!) { ${VM_STATS_GRAPHQL_MUTATION_FIELD}: ${actionName}(input: $input) }`,
        variables: actionPayload,
      };

      const responsePayload = await requestVmStatsJson<GraphQLEnvelope<{ vmStatsAction?: unknown }>>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
        headers,
      });

      const graphQLErrors = responsePayload.errors;
      if (Array.isArray(graphQLErrors) && graphQLErrors.length > 0) {
        const messageCandidates = graphQLErrors
          .map((entry) => (entry?.message ?? "").trim())
          .filter((entry) => entry.length > 0);
        const resolvedMessage = messageCandidates[0] ?? "GraphQL action returned an unknown error.";
        lastErrorMessage = resolvedMessage;
        if (isVmStatsActionMissingFieldError(resolvedMessage, actionName) || isVmStatsActionMissingFieldError(resolvedMessage, VM_STATS_GRAPHQL_MUTATION_FIELD)) {
          missingFieldErrorSeen = true;
          continue;
        }
        throw new Error(resolvedMessage);
      }

      const actionResult = responsePayload.data?.[VM_STATS_GRAPHQL_MUTATION_FIELD];
      if (!actionResult) {
        const message = `GraphQL response for ${actionName} did not return ${VM_STATS_GRAPHQL_MUTATION_FIELD}.`;
        lastErrorMessage = message;
        missingFieldErrorSeen = true;
        continue;
      }

      const resolved = asRecord(actionResult);
      const systems = asArray((resolved as GraphQLVmStatsSystemsResult).systems)
        .map(normalizeVmSystemProfile)
        .filter((system): system is VmSystemProfile => Boolean(system));
      if (systems.length > 0) {
        discoveredVmStatsHasuraActionName = actionName;
        return systems;
      }

      lastErrorMessage = `GraphQL action ${actionName} returned no systems list.`;
    } catch (error) {
      if (error instanceof Error) {
        lastErrorMessage = error.message;
      }
      if (isVmStatsActionMissingFieldError(lastErrorMessage, actionName)) {
        missingFieldErrorSeen = true;
        continue;
      }
      markVmStatsGraphqlActionUnavailable(lastErrorMessage);
      break;
    }
  }

  if (missingFieldErrorSeen) {
    try {
      const discoveredName = await discoverVmStatsActionName(headers, endpoint);
      if (discoveredName && !actionCandidates.includes(discoveredName)) {
        const payload = {
          query: `mutation VmStatsAction($input: json!) { ${VM_STATS_GRAPHQL_MUTATION_FIELD}: ${discoveredName}(input: $input) }`,
          variables: actionPayload,
        };
        const responsePayload = await requestVmStatsJson<GraphQLEnvelope<{ vmStatsAction?: unknown }>>(endpoint, {
          method: "POST",
          body: JSON.stringify(payload),
          headers,
        });
        if (Array.isArray(responsePayload.errors) && responsePayload.errors.length > 0) {
          const discoveredErrors = responsePayload.errors ?? [];
          const discoveredMessages = discoveredErrors
            .map((entry) => (entry?.message ?? "").trim())
            .filter((entry) => entry.length > 0);
          lastErrorMessage = discoveredMessages[0] ?? "GraphQL action returned an unknown error.";
          throw new Error(lastErrorMessage);
        }

        const actionResult = responsePayload.data?.[VM_STATS_GRAPHQL_MUTATION_FIELD];
        if (!actionResult) {
          throw new Error(`Discovered GraphQL action ${discoveredName} returned empty payload.`);
        }
        const resolved = asRecord(actionResult);
        const systems = asArray((resolved as GraphQLVmStatsSystemsResult).systems)
          .map(normalizeVmSystemProfile)
          .filter((system): system is VmSystemProfile => Boolean(system));
        if (systems.length > 0) {
          discoveredVmStatsHasuraActionName = discoveredName;
          return systems;
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        lastErrorMessage = error.message;
      }
      markVmStatsGraphqlActionUnavailable(lastErrorMessage);
    }
    if (missingFieldErrorSeen) {
      disableVmStatsGraphql("GraphQL systems action discovery returned no usable action for vm stats.");
    }
  }

  return [ORACLE_CLOUD_DIRECTUS_VM];
}

async function fetchVmStatsViaSnapshot(systemId: string, sections?: string): Promise<VmSystemStats> {
  const normalizedSections = sections === undefined
    ? normalizeVmStatsSections(vmStatsConfig.sections, vmStatsConfig.sections)
    : normalizeVmStatsSections(sections, "");
  const params = new URLSearchParams({
    system_id: systemId,
  });
  if (normalizedSections) {
    params.set("sections", normalizedSections);
  }
  if (hasVmStatsSection(normalizedSections, "services")) {
    params.set("state", systemStatusServiceStateFilter);
  }
  if (hasVmStatsSection(normalizedSections, "hardware")) {
    params.set("hardware_raw", "false");
  }
  if (hasVmStatsSection(normalizedSections, VM_STATS_LOGS_SECTION)) {
    params.set("range", systemStatusLogRange);
  }
  try {
    const response = await requestVmStatsJson<VmStatsSnapshotEnvelope>(
      buildVmStatsUrl(resolveVmStatsSnapshotPath(), params),
      {
        method: "GET",
      },
    );

    const snapshot = asRecord(response.snapshot);
    if (!snapshot) {
      throw createHttpError(422, "Snapshot response missing payload.");
    }
    return normalizeVmStatsSnapshot(snapshot as VmStatsSnapshot, systemId);
  } catch (error) {
    if (
      getHttpStatusFromError(error) === 401
      && hasVmStatsSection(normalizedSections, VM_STATS_LOGS_SECTION)
    ) {
      const reducedSections = stripVmStatsSection(normalizedSections, VM_STATS_LOGS_SECTION);
      if (reducedSections !== normalizedSections) {
        return fetchVmStatsViaSnapshot(systemId, reducedSections);
      }
    }

    if (shouldUseLocalVmStatsFallback(error)) {
      return getLocalVmStatsFallbackSnapshot(systemId);
    }
    throw error;
  }
}

async function listVmStatsSystemsViaSnapshot(): Promise<VmSystemProfile[]> {
  const response = await requestVmStatsJson<VmStatsSystemListEnvelope>(
    buildVmStatsUrl(resolveVmStatsSystemsPath()),
    {
      method: "GET",
    },
  );

  return asArray(response.systems)
    .map(normalizeVmSystemProfile)
    .filter((system): system is VmSystemProfile => Boolean(system));
}

async function listVmStatsSystems(): Promise<VmSystemProfile[]> {
  try {
    const systems = await listVmStatsSystemsViaGraphQL();
    if (systems.length > 0) {
      return systems;
    }
  } catch (error) {
    if (isVmStatsGraphqlActionUnavailableMessage(error instanceof Error ? error.message : "")) {
      disableVmStatsGraphql(error instanceof Error ? error.message : "GraphQL unavailable for vm stats systems.");
    }
    throw error instanceof Error ? error : new Error("GraphQL-only vm stats systems request failed.");
  }
  throw new Error("GraphQL systems action returned no systems list.");
}

async function loadLatestVmStats(
  systemId: string,
  sections?: string,
): Promise<VmSystemStats> {
  try {
    return await fetchVmStatsViaGraphQL(systemId, sections);
  } catch (error) {
    const message = error instanceof Error ? error.message : "GraphQL-only vm stats snapshot request failed.";
    if (isVmStatsGraphqlActionUnavailableMessage(message) || vmStatsGraphqlActionUnavailable) {
      disableVmStatsGraphql(message);
    }
    throw error instanceof Error ? error : new Error(message);
  }
}

const vmMonitoringService: VmMonitoringService = {
  async listSystems() {
    return listVmStatsSystems();
  },
  async fetchLatestStats(systemId: string, sections?: string) {
    try {
      return await loadLatestVmStats(systemId, sections);
    } catch (error) {
      const message = error instanceof Error ? error.message : "VM stats error.";
      systemStatusError = `VM stats error: ${message}`;
      throw error;
    }
  },
};

function clearSelectedMfeModule(): void {
  setConfigValue("selectedModuleKey", "");
  persistRegistryFilters();
  mfeDetailsLoading = false;
  mfeDetailsLoadingModuleKey = null;
  mfeRegistryDetails = null;
  render();
}

function getSystemStatusSystems(): VmSystemProfile[] {
  return monitoredSystems;
}

function getVmSystemProfileSections(profile: VmSystemProfile | null): VmStatsSectionDefinition[] {
  const record = asRecord(profile);
  return asArray(record?.sections)
    .map(normalizeVmStatsSectionDefinition)
    .filter((section): section is VmStatsSectionDefinition => Boolean(section));
}

function getVmSystemEndpointSummary(profile: VmSystemProfile | null): string {
  const record = asRecord(profile);
  if (!record) {
    return "";
  }
  const sshHost = asString(record.sshHost, asString(record.ssh_host, profile?.hostname ?? ""));
  const dbHost = asString(record.dbHost, asString(record.db_host));
  const dbPort = asPositiveIntegerValue(record.dbPort ?? record.db_port, 0);
  const parts = [
    sshHost ? `SSH ${sshHost}` : "",
    dbHost ? `DB ${dbHost}${dbPort ? `:${dbPort}` : ""}` : "",
  ].filter(Boolean);
  return parts.join(" · ");
}

function hasAnyVmStatsLoadedSection(snapshot: VmSystemStats | null, sections: string[]): boolean {
  return sections.some((section) => hasVmStatsLoadedSection(snapshot, section));
}

function hasVmStatsProfileSectionReturned(snapshot: VmSystemStats | null, sectionId: string): boolean {
  return hasVmStatsLoadedSection(snapshot, sectionId)
    || hasVmStatsLoadedSection(snapshot, `${sectionId}:db`)
    || hasVmStatsLoadedSection(snapshot, `${sectionId}:ssh`);
}

function countVmStatsReturnedProfileSections(snapshot: VmSystemStats | null, sections: VmStatsSectionDefinition[]): number {
  return sections.filter((section) => hasVmStatsProfileSectionReturned(snapshot, section.id)).length;
}

function formatVmStatsLoadedValue(snapshot: VmSystemStats | null, sections: string[], value: string): string {
  return hasAnyVmStatsLoadedSection(snapshot, sections) ? value : "Pending";
}

function getActiveSystemStatusId(): string | null {
  return systemStatusSelectedId;
}

function getActiveSystemStatusProfile(): VmSystemProfile | null {
  const activeId = getActiveSystemStatusId();
  if (!activeId) {
    return null;
  }
  return monitoredSystems.find((entry) => entry.id === activeId) ?? null;
}

function getActiveSystemStatusSnapshot(): VmSystemStats | null {
  const activeId = getActiveSystemStatusId();
  return activeId ? systemStatusBySystem[activeId] ?? null : null;
}

function getSystemStatusServices(): VmSystemService[] {
  const selectedSnapshot = getActiveSystemStatusSnapshot();
  return selectedSnapshot?.services ?? [];
}

function renderSystemStatusView(): boolean {
  if (state.activeView !== "system-status") {
    return false;
  }
  render();
  return true;
}

function getVmSystemStatsFingerprint(snapshot: VmSystemStats | null | undefined): string {
  return snapshot ? JSON.stringify(snapshot) : "";
}

function setSystemStatusSnapshotIfChanged(systemId: string, snapshot: VmSystemStats): boolean {
  if (getVmSystemStatsFingerprint(systemStatusBySystem[systemId]) === getVmSystemStatsFingerprint(snapshot)) {
    return false;
  }
  systemStatusBySystem[systemId] = snapshot;
  return true;
}

function syncSystemStatusSelectedService(snapshot: VmSystemStats | null): void {
  if (!snapshot || snapshot.services.length === 0) {
    systemStatusSelectedServiceId = null;
    return;
  }

  const isSelectionValid = snapshot.services.some((entry) => entry.id === systemStatusSelectedServiceId);
  if (!isSelectionValid) {
    systemStatusSelectedServiceId = snapshot.services[0].id;
  }
}

function setSystemStatusSelectedService(serviceId: string): void {
  if (systemStatusSelectedServiceId === serviceId) {
    return;
  }
  systemStatusSelectedServiceId = serviceId;
  renderSystemStatusView();
}

function setSystemStatusDetailTab(tab: SystemStatusDetailTab): void {
  if (systemStatusDetailTab === tab) {
    void loadSystemStatusDetailTabData(tab);
    return;
  }
  systemStatusDetailTab = tab;
  renderSystemStatusView();
  void loadSystemStatusDetailTabData(tab);
}

function inferVmStatsLogUnitFallback(service: VmSystemService | undefined): string {
  if (!service) {
    return "";
  }
  if (service.id === "postgresql.service" || service.name === "postgresql.service") {
    const match = service.command.match(/pg_ctlcluster\s+([A-Za-z0-9_.-]+)/);
    if (match?.[1]) {
      return `postgresql@${match[1]}.service`;
    }
    return "postgresql@16-main.service";
  }
  return "";
}

function setSystemStatusServiceStateFilter(value: VmStatsServiceStateFilter): void {
  if (systemStatusServiceStateFilter === value) {
    return;
  }
  systemStatusServiceStateFilter = value;
  systemStatusSelectedServiceId = null;
  systemStatusLogsError = null;
  renderSystemStatusView();
  void loadSystemStatusDetailTabData("services", true);
}

function setSystemStatusLogRange(value: VmStatsLogRange): void {
  if (systemStatusLogRange === value) {
    return;
  }
  systemStatusLogRange = value;
  systemStatusLogsError = null;
  systemStatusLogFileError = null;
  renderSystemStatusView();
  if (systemStatusDetailTab === "logs") {
    void loadSystemStatusDetailTabData("logs", true);
  }
  if (systemStatusLogDialogServiceId) {
    void loadSystemStatusServiceLogs(systemStatusLogDialogServiceId);
  }
  if (systemStatusLogFileDialogPath) {
    void loadSystemStatusLogFile(systemStatusLogFileDialogPath);
  }
}

function isVmHardwareRawLoaded(hardware: VmHardwareInfo | null | undefined): boolean {
  const source = normalizeVmHardwareInfo(hardware);
  if (!source) {
    return false;
  }
  if (asBooleanValue(source.include_raw) === true) {
    return true;
  }
  const pci = asRecord(source.pci);
  return Boolean(asString(source.kernel_modules) || asString(pci?.raw_verbose));
}

function openSystemStatusHardwareDialog(): void {
  if (!systemStatusHardwareDialogOpen) {
    systemStatusHardwareDialogScrollTop = 0;
  }
  systemStatusHardwareDialogOpen = true;
  systemStatusHardwareError = null;
  renderSystemStatusView();
  const systemId = systemStatusSelectedId;
  const currentHardware = systemId ? systemStatusBySystem[systemId]?.hardware : null;
  if (!isVmHardwareRawLoaded(currentHardware)) {
    void loadSystemStatusHardwareDetails(true);
  }
}

function closeSystemStatusHardwareDialog(): void {
  systemStatusHardwareDialogOpen = false;
  systemStatusHardwareExpandedNodeId = null;
  systemStatusHardwareDialogScrollTop = 0;
  renderSystemStatusView();
}

function ensureSystemStatusHardwareSummaryLoaded(): void {
  const systemId = systemStatusSelectedId;
  if (!systemId || (systemStatusHardwareLoading && systemStatusHardwareLoadingSystemId === systemId)) {
    return;
  }
  if (normalizeVmHardwareInfo(systemStatusBySystem[systemId]?.hardware)) {
    return;
  }
  void loadSystemStatusHardwareDetails(false);
}

function getSystemStatusHardwareDialogBody(): HTMLElement | null {
  return appRoot?.querySelector<HTMLElement>(SYSTEM_STATUS_HARDWARE_DIALOG_BODY_SELECTOR)
    ?? document.querySelector<HTMLElement>(SYSTEM_STATUS_HARDWARE_DIALOG_BODY_SELECTOR);
}

function rememberSystemStatusHardwareDialogScrollTop(scrollTop: number): number {
  systemStatusHardwareDialogScrollTop = Math.max(0, Math.floor(scrollTop));
  return systemStatusHardwareDialogScrollTop;
}

function captureSystemStatusHardwareDialogScrollTop(): number {
  const dialogBody = getSystemStatusHardwareDialogBody();
  if (dialogBody && dialogBody.scrollTop > 0) {
    return rememberSystemStatusHardwareDialogScrollTop(dialogBody.scrollTop);
  }
  return systemStatusHardwareDialogScrollTop;
}

function applySystemStatusHardwareDialogScrollTop(scrollTop: number): void {
  const targetScrollTop = rememberSystemStatusHardwareDialogScrollTop(scrollTop);
  const dialogBody = getSystemStatusHardwareDialogBody();
  if (dialogBody) {
    dialogBody.scrollTop = targetScrollTop;
  }
}

function restoreSystemStatusHardwareDialogScrollTop(scrollTop: number): void {
  applySystemStatusHardwareDialogScrollTop(scrollTop);
}

function renderSystemStatusHardwareDialogPreservingScroll(): void {
  const scrollTop = captureSystemStatusHardwareDialogScrollTop();
  if (!renderSystemStatusView()) {
    return;
  }
  restoreSystemStatusHardwareDialogScrollTop(scrollTop);
}

function setSystemStatusHardwareExpandedNode(nodeId: string): void {
  systemStatusHardwareExpandedNodeId = systemStatusHardwareExpandedNodeId === nodeId ? null : nodeId;
  renderSystemStatusHardwareDialogPreservingScroll();
}

function openSystemStatusLogDialog(serviceId: string): void {
  systemStatusSelectedServiceId = serviceId;
  systemStatusLogDialogServiceId = serviceId;
  systemStatusLogFileDialogPath = null;
  systemStatusLogsError = null;
  renderSystemStatusView();
  void loadSystemStatusServiceLogs(serviceId);
}

function openSystemStatusLogFileDialog(filePath: string): void {
  systemStatusLogFileDialogPath = filePath;
  systemStatusLogDialogServiceId = null;
  systemStatusLogFileError = null;
  renderSystemStatusView();
  void loadSystemStatusLogFile(filePath);
}

function closeSystemStatusLogDialog(): void {
  systemStatusLogDialogServiceId = null;
  renderSystemStatusView();
}

function closeSystemStatusLogFileDialog(): void {
  systemStatusLogFileDialogPath = null;
  renderSystemStatusView();
}

function invalidateSystemStatusSelectionLoads(): void {
  systemStatusSnapshotLoadSequence += 1;
  systemStatusLoading = false;
  systemStatusLoadingSystemId = null;
  systemStatusHardwareLoadSequence += 1;
  systemStatusHardwareLoading = false;
  systemStatusHardwareLoadingSystemId = null;
  systemStatusDetailSectionLoadSequence += 1;
  systemStatusDetailSectionLoading = null;
  systemStatusDetailSectionLoadingSystemId = null;
  systemStatusLogsLoadSequence += 1;
  systemStatusLogsLoadingServiceId = null;
  systemStatusLogFileLoadSequence += 1;
  systemStatusLogFileLoadingPath = null;
}

function closeSystemStatusDetails(): void {
  invalidateSystemStatusSelectionLoads();
  systemStatusDetailsOpen = false;
  systemStatusLogDialogServiceId = null;
  systemStatusLogFileDialogPath = null;
  systemStatusLogsLoadingServiceId = null;
  systemStatusLogFileLoadingPath = null;
  systemStatusLogsError = null;
  systemStatusLogFileError = null;
  systemStatusHardwareDialogOpen = false;
  systemStatusHardwareError = null;
  systemStatusHardwareExpandedNodeId = null;
  systemStatusHardwareDialogScrollTop = 0;
  renderSystemStatusView();
  ensureSystemStatusSummaryRefresh();
  void loadSystemStatusSummaries();
}

function setActiveSystemStatusId(systemId: string): void {
  const exists = monitoredSystems.some((entry) => entry.id === systemId);
  if (!exists) {
    return;
  }
  systemStatusDetailsOpen = true;
  stopSystemStatusSummaryRefresh();
  systemStatusDetailTab = "storage";
  systemStatusLogDialogServiceId = null;
  systemStatusLogFileDialogPath = null;
  systemStatusHardwareDialogOpen = false;
  systemStatusHardwareError = null;
  systemStatusHardwareExpandedNodeId = null;
  systemStatusHardwareDialogScrollTop = 0;
  if (systemStatusSelectedId === systemId) {
    syncSystemStatusSelectedService(getActiveSystemStatusSnapshot());
    ensureSystemStatusHardwareSummaryLoaded();
    void loadSystemStatusSnapshot(systemId);
    return;
  }

  invalidateSystemStatusSelectionLoads();
  systemStatusSelectedId = systemId;
  systemStatusSelectedServiceId = null;
  syncSystemStatusSelectedService(systemStatusBySystem[systemId] ?? null);
  renderSystemStatusView();
  ensureSystemStatusHardwareSummaryLoaded();
  void loadSystemStatusSnapshot(systemId);
}

function ensureSystemStatusSelectedFallback(): void {
  if (systemStatusSelectedId && monitoredSystems.length === 0) {
    systemStatusSelectedId = null;
    return;
  }
  if (!systemStatusSelectedId && monitoredSystems.length > 0) {
    systemStatusSelectedId = monitoredSystems[0].id;
  }
  if (systemStatusDetailsOpen && systemStatusSelectedId && systemStatusBySystem[systemStatusSelectedId] === undefined) {
    void loadSystemStatusSnapshot(systemStatusSelectedId);
    return;
  }
  if (systemStatusDetailsOpen && systemStatusSelectedId && systemStatusBySystem[systemStatusSelectedId]) {
    syncSystemStatusSelectedService(systemStatusBySystem[systemStatusSelectedId]);
  }
}

function stopSystemStatusSummaryRefresh(): void {
  if (systemStatusSummaryRefreshHandle !== null) {
    window.clearInterval(systemStatusSummaryRefreshHandle);
    systemStatusSummaryRefreshHandle = null;
  }
}

function ensureSystemStatusSummaryRefresh(): void {
  if (systemStatusSummaryRefreshHandle !== null) {
    return;
  }
  systemStatusSummaryRefreshHandle = window.setInterval(() => {
    if (state.activeView === "system-status") {
      void loadSystemStatusSummaries();
    } else {
      stopSystemStatusSummaryRefresh();
    }
  }, SYSTEM_STATUS_SUMMARY_REFRESH_MS);
}

function mergeSystemStatusSummary(current: VmSystemStats | undefined, summary: VmSystemStats): VmSystemStats {
  if (!current) {
    return summary;
  }
  const merged: VmSystemStats = {
    ...current,
    ...summary,
    dbSessions: current.dbSessions,
    sshSessions: current.sshSessions,
    processCount: current.processCount,
    processes: current.processes,
    storageInventory: summary.storageInventory.length > 0 ? summary.storageInventory : current.storageInventory,
    hardware: current.hardware,
    services: current.services,
    listeningPorts: current.listeningPorts,
    logFiles: summary.logFiles.length > 0 ? summary.logFiles : current.logFiles,
    logFileContents: current.logFileContents,
    serviceLogs: current.serviceLogs,
  };
  return withVmStatsLoadedSections(
    merged,
    dedupePreserveOrder([...getVmStatsLoadedSections(current), ...getVmStatsLoadedSections(summary)]),
  );
}

function getSystemStatusDetailTabSections(tab: SystemStatusDetailTab): string[] {
  if (tab === "storage") {
    return ["storage"];
  }
  if (tab === "services") {
    return ["services", "processes"];
  }
  if (tab === "hardware") {
    return ["hardware"];
  }
  if (tab === "ports") {
    return ["ports"];
  }
  if (tab === "logs") {
    return [VM_STATS_LOGS_SECTION];
  }
  return [];
}

function getSystemStatusInitialSnapshotSections(): string {
  const configuredSections = splitVmStatsSections(
    normalizeVmStatsSections(vmStatsConfig.sections, DEFAULT_VM_STATS_QUERY_SECTIONS),
  );
  const configuredSet = new Set(configuredSections.map((section) => section.toLowerCase()));
  const desiredSections = dedupePreserveOrder([
    ...SYSTEM_STATUS_INITIAL_DETAIL_SECTIONS,
    ...getSystemStatusDetailTabSections(systemStatusDetailTab),
  ]);
  const selectedSections = configuredSet.has("all")
    ? desiredSections
    : desiredSections.filter((section) => configuredSet.has(section.toLowerCase()));
  return (selectedSections.length > 0 ? selectedSections : configuredSections.slice(0, 1)).join(",");
}

function hasSystemStatusSectionData(snapshot: VmSystemStats | undefined, section: string): boolean {
  if (!snapshot) {
    return false;
  }
  const loadedSections = getVmStatsLoadedSections(snapshot);
  if (loadedSections.length === 0 || !hasVmStatsLoadedSection(snapshot, section)) {
    return false;
  }
  const normalized = section.toLowerCase();
  if (normalized === "storage") {
    return snapshot.storageMounts.length > 0 || snapshot.storageInventory.length > 0 || snapshot.storageTotalGb > 0;
  }
  if (normalized === "services") {
    return snapshot.services.length > 0;
  }
  if (normalized === "processes") {
    return (snapshot.processes?.length ?? 0) > 0 || snapshot.processCount > 0;
  }
  if (normalized === "hardware") {
    return Boolean(snapshot.hardware && Object.keys(snapshot.hardware).length > 0);
  }
  if (normalized === "ports") {
    return snapshot.listeningPorts.length > 0;
  }
  if (normalized === VM_STATS_LOGS_SECTION) {
    return snapshot.logFiles.length > 0;
  }
  return true;
}

function mergeVmServiceRows(current: VmSystemService[], update: VmSystemService[]): VmSystemService[] {
  const merged = new Map<string, VmSystemService>();
  for (const service of current) {
    const key = service.id || service.name;
    if (key) {
      merged.set(key, service);
    }
  }
  for (const service of update) {
    const key = service.id || service.name;
    if (key) {
      merged.set(key, service);
    }
  }
  return [...merged.values()];
}

function mergeSystemStatusDetailSections(
  current: VmSystemStats | undefined,
  update: VmSystemStats,
  sections: string[],
  replaceSections = false,
): VmSystemStats {
  if (!current) {
    return update;
  }
  const merged: VmSystemStats = {
    ...current,
    collectedAt: update.collectedAt,
  };
  const normalizedSections = sections.map((section) => section.toLowerCase());

  if (normalizedSections.includes("quick")) {
    merged.status = update.status;
    merged.cpuPercent = update.cpuPercent;
    merged.loadAverage = update.loadAverage;
    merged.memoryPercent = update.memoryPercent;
    merged.swapPercent = update.swapPercent;
    merged.swapTotalGb = update.swapTotalGb;
    merged.networkInMbps = update.networkInMbps;
    merged.networkOutMbps = update.networkOutMbps;
    merged.uptimeHours = update.uptimeHours;
  }

  if (normalizedSections.includes("storage")) {
    merged.diskPercent = update.diskPercent;
    merged.storageUsedGb = update.storageUsedGb;
    merged.storageTotalGb = update.storageTotalGb;
    merged.storageUsedPercent = update.storageUsedPercent;
    merged.storageInodePercent = update.storageInodePercent;
    merged.storageMounts = update.storageMounts;
    merged.storageInventory = update.storageInventory.length > 0 ? update.storageInventory : current.storageInventory;
  }

  if (normalizedSections.includes("services")) {
    merged.services = replaceSections
      ? update.services
      : update.services.length > 0
        ? mergeVmServiceRows(current.services, update.services)
        : current.services;
  }

  if (normalizedSections.includes("processes")) {
    merged.processCount = replaceSections || update.processCount > 0 ? update.processCount : current.processCount;
    merged.processes = replaceSections ? update.processes : update.processes ?? current.processes;
  }

  if (normalizedSections.includes("hardware")) {
    merged.hardware = replaceSections ? update.hardware : update.hardware ?? current.hardware;
  }

  if (normalizedSections.includes("ports")) {
    merged.listeningPorts = update.listeningPorts;
  }

  if (normalizedSections.includes(VM_STATS_LOGS_SECTION)) {
    merged.logFiles = replaceSections ? update.logFiles : update.logFiles.length > 0 ? update.logFiles : current.logFiles;
    merged.logFileContents = replaceSections
      ? update.logFileContents
      : {
        ...current.logFileContents,
        ...update.logFileContents,
      };
    merged.serviceLogs = replaceSections
      ? update.serviceLogs
      : {
        ...current.serviceLogs,
        ...update.serviceLogs,
      };
  }

  return withVmStatsLoadedSections(
    merged,
    dedupePreserveOrder([...getVmStatsLoadedSections(current), ...getVmStatsLoadedSections(update), ...sections]),
  );
}

async function loadSystemStatusDetailTabData(tab: SystemStatusDetailTab, forceReload = false): Promise<void> {
  const systemId = systemStatusSelectedId;
  if (
    !systemId
    || (
      systemStatusDetailSectionLoading === tab
      && systemStatusDetailSectionLoadingSystemId === systemId
    )
  ) {
    return;
  }
  const current = systemStatusBySystem[systemId];
  const sections = getSystemStatusDetailTabSections(tab);
  const missingSections = forceReload ? sections : sections.filter((section) => !hasSystemStatusSectionData(current, section));
  if (missingSections.length === 0) {
    return;
  }

  const loadSequence = ++systemStatusDetailSectionLoadSequence;
  systemStatusDetailSectionLoading = tab;
  systemStatusDetailSectionLoadingSystemId = systemId;
  systemStatusError = null;
  renderSystemStatusView();

  try {
    const update = await fetchVmStatsViaGraphQL(systemId, missingSections.join(","));
    if (loadSequence !== systemStatusDetailSectionLoadSequence || systemStatusSelectedId !== systemId) {
      return;
    }
    const merged = mergeSystemStatusDetailSections(
      systemStatusBySystem[systemId],
      update,
      missingSections,
      forceReload,
    );
    setSystemStatusSnapshotIfChanged(systemId, merged);
    if (systemStatusSelectedId === systemId) {
      syncSystemStatusSelectedService(systemStatusBySystem[systemId]);
    }
  } catch (error) {
    if (loadSequence === systemStatusDetailSectionLoadSequence) {
      systemStatusError = error instanceof Error ? error.message : `Failed to load ${tab} data.`;
    }
  } finally {
    if (loadSequence === systemStatusDetailSectionLoadSequence) {
      systemStatusDetailSectionLoading = null;
      systemStatusDetailSectionLoadingSystemId = null;
      renderSystemStatusView();
    }
  }
}

async function loadSystemStatusHardwareDetails(includeRaw = false): Promise<void> {
  const systemId = systemStatusSelectedId;
  if (!systemId || (systemStatusHardwareLoading && systemStatusHardwareLoadingSystemId === systemId)) {
    return;
  }

  const loadSequence = ++systemStatusHardwareLoadSequence;
  systemStatusHardwareLoading = true;
  systemStatusHardwareLoadingSystemId = systemId;
  systemStatusHardwareError = null;
  renderSystemStatusHardwareDialogPreservingScroll();

  try {
    const headers = await buildVmStatsHeaders(true);
    const endpoint = resolveVmStatsGraphQLEndpoint();
    const snapshot = await fetchVmStatsSnapshotViaGraphQLSingleWithRetry(
      systemId,
      "hardware",
      headers,
      endpoint,
      { hardware_raw: includeRaw },
    );
    if (loadSequence !== systemStatusHardwareLoadSequence || systemStatusSelectedId !== systemId) {
      return;
    }
    const normalized = normalizeVmStatsSnapshot(snapshot, systemId);
    const merged = mergeSystemStatusDetailSections(
      systemStatusBySystem[systemId],
      normalized,
      ["hardware"],
      true,
    );
    setSystemStatusSnapshotIfChanged(systemId, merged);
  } catch (error) {
    if (loadSequence === systemStatusHardwareLoadSequence) {
      systemStatusHardwareError = error instanceof Error ? error.message : "Failed to load hardware inventory.";
    }
  } finally {
    if (loadSequence === systemStatusHardwareLoadSequence) {
      systemStatusHardwareLoading = false;
      systemStatusHardwareLoadingSystemId = null;
      renderSystemStatusHardwareDialogPreservingScroll();
    }
  }
}

async function loadSystemStatusSummary(systemId: string): Promise<boolean> {
  const headers = await buildVmStatsHeaders(true);
  const endpoint = resolveVmStatsGraphQLEndpoint();
  const snapshot = await fetchVmStatsSnapshotViaGraphQLSingle(
    systemId,
    SYSTEM_STATUS_SUMMARY_SECTIONS,
    headers,
    endpoint,
    { detail: "summary", limit: 1 },
  );
  const summary = withVmStatsLoadedSections(
    normalizeVmStatsSnapshot(snapshot, systemId),
    splitVmStatsSections(SYSTEM_STATUS_SUMMARY_SECTIONS),
  );
  const merged = mergeSystemStatusSummary(systemStatusBySystem[systemId], summary);
  return setSystemStatusSnapshotIfChanged(systemId, merged);
}

async function loadSystemStatusSummaries(): Promise<void> {
  if (systemStatusSummaryLoading || monitoredSystems.length === 0) {
    return;
  }
  const targetSystems = systemStatusDetailsOpen && systemStatusSelectedId
    ? monitoredSystems.filter((system) => system.id === systemStatusSelectedId)
    : monitoredSystems;
  if (targetSystems.length === 0) {
    return;
  }
  systemStatusSummaryLoading = true;
  let changed = false;
  const previousError = systemStatusError;
  try {
    const results = await Promise.all(targetSystems.map((system) => loadSystemStatusSummary(system.id)));
    changed = results.some(Boolean);
    systemStatusError = null;
  } catch (error) {
    systemStatusError = error instanceof Error ? error.message : "Failed to load system summaries.";
  } finally {
    systemStatusSummaryLoading = false;
    if (changed || systemStatusError !== previousError) {
      renderSystemStatusView();
    }
  }
}

async function loadSystemStatusCatalog(): Promise<void> {
  if (systemStatusSystemsLoading) {
    return;
  }
  systemStatusSystemsLoading = true;
  systemStatusError = null;
  renderSystemStatusView();

  try {
    monitoredSystems = await vmMonitoringService.listSystems();
    systemStatusSystemsLoaded = true;
    ensureSystemStatusSelectedFallback();
    if (!systemStatusDetailsOpen) {
      ensureSystemStatusSummaryRefresh();
      void loadSystemStatusSummaries();
    }
  } catch (error) {
    systemStatusError = error instanceof Error ? error.message : "Failed to load monitored systems.";
  } finally {
    systemStatusSystemsLoading = false;
    renderSystemStatusView();
  }
}

async function loadSystemStatusServiceLogs(serviceId: string): Promise<void> {
  const systemId = systemStatusSelectedId;
  if (!systemId || systemStatusLogsLoadingServiceId === serviceId) {
    return;
  }

  const loadSequence = ++systemStatusLogsLoadSequence;
  systemStatusLogsLoadingServiceId = serviceId;
  systemStatusLogsError = null;
  renderSystemStatusView();

  try {
    const headers = await buildVmStatsHeaders(true);
    const endpoint = resolveVmStatsGraphQLEndpoint();
    const currentSnapshot = systemStatusBySystem[systemId] ?? normalizeVmStatsSnapshot({ system_id: systemId, systemId }, systemId);
    const selectedService = currentSnapshot.services.find((service) => service.id === serviceId || service.name === serviceId);
    const logServiceCandidates = dedupePreserveOrder([
      serviceId,
      inferVmStatsLogUnitFallback(selectedService),
    ].filter((entry): entry is string => Boolean(entry)));
    let mergedLogs: Record<string, VmServiceLogLine[]> = {};

    for (const logServiceId of logServiceCandidates) {
      const snapshot = await fetchVmStatsSnapshotViaGraphQLSingle(
        systemId,
        VM_STATS_LOGS_SECTION,
        headers,
        endpoint,
        { service: logServiceId, lines: 200, range: systemStatusLogRange },
      );
      const normalized = normalizeVmStatsSnapshot(snapshot, systemId);
      mergedLogs = {
        ...mergedLogs,
        ...normalized.serviceLogs,
      };
      const returnedLogs = Object.values(normalized.serviceLogs).flat();
      if (returnedLogs.length > 0) {
        if (logServiceId !== serviceId) {
          mergedLogs[serviceId] = returnedLogs;
        }
        break;
      }
    }

    if (loadSequence !== systemStatusLogsLoadSequence || systemStatusSelectedId !== systemId) {
      return;
    }
    const merged = withVmStatsLoadedSections(
      {
        ...currentSnapshot,
        serviceLogs: {
          ...currentSnapshot.serviceLogs,
          ...mergedLogs,
        },
      },
      dedupePreserveOrder([...getVmStatsLoadedSections(currentSnapshot), VM_STATS_LOGS_SECTION]),
    );
    setSystemStatusSnapshotIfChanged(systemId, merged);
  } catch (error) {
    if (loadSequence === systemStatusLogsLoadSequence) {
      systemStatusLogsError = error instanceof Error ? error.message : "Failed to load service logs.";
    }
  } finally {
    if (loadSequence === systemStatusLogsLoadSequence) {
      systemStatusLogsLoadingServiceId = null;
      renderSystemStatusView();
    }
  }
}

async function loadSystemStatusLogFile(filePath: string): Promise<void> {
  const systemId = systemStatusSelectedId;
  if (!systemId || systemStatusLogFileLoadingPath === filePath) {
    return;
  }

  const loadSequence = ++systemStatusLogFileLoadSequence;
  systemStatusLogFileLoadingPath = filePath;
  systemStatusLogFileError = null;
  renderSystemStatusView();

  try {
    const headers = await buildVmStatsHeaders(true);
    const endpoint = resolveVmStatsGraphQLEndpoint();
    const snapshot = await fetchVmStatsSnapshotViaGraphQLSingle(
      systemId,
      VM_STATS_LOGS_SECTION,
      headers,
      endpoint,
      { file: filePath, lines: 300, range: systemStatusLogRange },
    );
    if (loadSequence !== systemStatusLogFileLoadSequence || systemStatusSelectedId !== systemId) {
      return;
    }
    const normalized = normalizeVmStatsSnapshot(snapshot, systemId);
    const merged = mergeSystemStatusDetailSections(
      systemStatusBySystem[systemId],
      normalized,
      [VM_STATS_LOGS_SECTION],
    );
    setSystemStatusSnapshotIfChanged(systemId, merged);
  } catch (error) {
    if (loadSequence === systemStatusLogFileLoadSequence) {
      systemStatusLogFileError = error instanceof Error ? error.message : "Failed to load log file.";
    }
  } finally {
    if (loadSequence === systemStatusLogFileLoadSequence) {
      systemStatusLogFileLoadingPath = null;
      renderSystemStatusView();
    }
  }
}

async function loadSystemStatusSnapshot(systemId: string | null): Promise<void> {
  if (!systemId || (systemStatusLoading && systemStatusLoadingSystemId === systemId)) {
    return;
  }
  const loadSequence = ++systemStatusSnapshotLoadSequence;
  systemStatusLoading = true;
  systemStatusLoadingSystemId = systemId;
  systemStatusError = null;
  renderSystemStatusView();

  try {
    const sections = getSystemStatusInitialSnapshotSections();
    const snapshot = await vmMonitoringService.fetchLatestStats(systemId, sections);
    if (loadSequence !== systemStatusSnapshotLoadSequence || systemStatusSelectedId !== systemId) {
      return;
    }
    const currentSnapshot = systemStatusBySystem[systemId];
    const mergeSections = getVmStatsMergeSections(snapshot);
    const merged = currentSnapshot && mergeSections.length > 0 && !mergeSections.includes("all")
      ? mergeSystemStatusDetailSections(currentSnapshot, snapshot, mergeSections)
      : snapshot;
    setSystemStatusSnapshotIfChanged(systemId, merged);
    syncSystemStatusSelectedService(systemStatusBySystem[systemId]);
    const appliedSnapshot = systemStatusBySystem[systemId];
    const configuredSections = normalizeVmStatsSections(vmStatsConfig.sections, DEFAULT_VM_STATS_QUERY_SECTIONS);
    if (
      systemStatusSelectedId === systemId
      && !normalizeVmHardwareInfo(appliedSnapshot?.hardware)
      && !systemStatusHardwareLoading
      && (hasVmStatsSection(configuredSections, "hardware") || hasVmStatsSection(configuredSections, "all"))
    ) {
      void loadSystemStatusHardwareDetails(false);
    }
  } catch (error) {
    if (loadSequence === systemStatusSnapshotLoadSequence) {
      systemStatusError = error instanceof Error ? error.message : "Failed to load system status.";
    }
  } finally {
    if (loadSequence === systemStatusSnapshotLoadSequence) {
      systemStatusLoading = false;
      systemStatusLoadingSystemId = null;
      renderSystemStatusView();
    }
  }
}

function normalizeRuntimeStatusSummary(raw: unknown): RuntimeCanarySummary {
  const source = asRecord(raw) ?? {};
  const nestedSummary = asRecord(source.summary);
  const summarySource = nestedSummary ?? source;
  const countsSource = asRecord(summarySource.counts) ?? {};
  const items = asArray(summarySource.items).map((entry) => {
    const item = asRecord(entry) ?? {};
    return {
      definition: (asRecord(item.definition) ?? {}) as RuntimeCanaryDefinition,
      latest_run: asRecord(item.latest_run) as RuntimeCanaryRun | null,
    };
  }).filter((entry) => Boolean(entry.definition.key));

  return {
    ok: asBooleanValue(summarySource.ok) !== false,
    generated_at: asString(summarySource.generated_at, nowStamp()),
    counts: {
      definitions: asPositiveIntegerValue(countsSource.definitions, items.length),
      enabled: asPositiveIntegerValue(countsSource.enabled, items.filter((entry) => entry.definition.enabled).length),
      healthy: asPositiveIntegerValue(countsSource.healthy, 0),
      warning: asPositiveIntegerValue(countsSource.warning, 0),
      critical: asPositiveIntegerValue(countsSource.critical, 0),
      unknown: asPositiveIntegerValue(countsSource.unknown, 0),
    },
    items,
  };
}

function normalizeRuntimeStatusRunDetail(raw: unknown): RuntimeCanaryRunDetail {
  const source = asRecord(raw) ?? {};
  const nestedDetail = asRecord(source.detail);
  const nestedResult = asRecord(source.result);
  const detailSource = nestedDetail ?? nestedResult ?? source;
  return {
    ok: asBooleanValue(detailSource.ok) !== false,
    run: asRecord(detailSource.run) as RuntimeCanaryRun | null,
    steps: asArray(detailSource.steps)
      .map((step) => asRecord(step) as RuntimeCanaryStep | null)
      .filter((step): step is RuntimeCanaryStep => Boolean(step)),
  };
}

async function loadRuntimeStatusSummary(force = false): Promise<void> {
  if (runtimeStatusLoading) {
    return;
  }
  if (runtimeStatusLoaded && !force) {
    return;
  }

  runtimeStatusLoading = true;
  runtimeStatusError = null;
  render();

  try {
    const response = await requestRuntimeStatusAction<unknown>({
      action: "summary",
    });
    runtimeStatusSummary = normalizeRuntimeStatusSummary(response);
    runtimeStatusLoaded = true;
    const selectedRunId = runtimeStatusSelectedRunDetail?.run?.id;
    if (selectedRunId) {
      const stillPresent = runtimeStatusSummary.items.some((item) => item.latest_run?.id === selectedRunId);
      if (!stillPresent) {
        runtimeStatusSelectedRunDetail = null;
      }
    }
  } catch (error) {
    runtimeStatusError = error instanceof Error ? error.message : "Failed to load runtime status.";
  } finally {
    runtimeStatusLoading = false;
    render();
  }
}

async function loadRuntimeStatusRunDetail(runId: string): Promise<void> {
  if (!runId || runtimeStatusRunDetailLoadingId === runId) {
    return;
  }

  runtimeStatusRunDetailLoadingId = runId;
  runtimeStatusError = null;
  render();

  try {
    const response = await requestRuntimeStatusAction<unknown>({
      action: "run_detail",
      run_id: runId,
    });
    runtimeStatusSelectedRunDetail = normalizeRuntimeStatusRunDetail(response);
  } catch (error) {
    runtimeStatusError = error instanceof Error ? error.message : "Failed to load canary run details.";
  } finally {
    runtimeStatusRunDetailLoadingId = null;
    render();
  }
}

async function triggerRuntimeStatusCanary(definitionKey: string): Promise<void> {
  if (!definitionKey || runtimeStatusActionInFlightKey) {
    return;
  }

  runtimeStatusActionInFlightKey = definitionKey;
  runtimeStatusError = null;
  render();

  try {
    const idempotencyKey = `runtime-canary:${definitionKey}:${createUuid()}`;
    const receipt = await submitPlatformContractOperation({
      type: "internal.platform.runtime-canary.run",
      version: "1.0.0",
      payload: {
        definition_key: definitionKey,
        source: "manual",
        request_id: idempotencyKey,
      },
      idempotencyKey,
      correlationId: idempotencyKey,
      resource: {
        kind: "platform.runtime-canary",
        id: definitionKey,
        displayName: definitionKey,
      },
      metadata: { initiated_from: "runtime-status", durable_transport: "kafka" },
    });
    const detail = normalizeRuntimeStatusRunDetail(receipt.result);
    if (detail.run) {
      runtimeStatusSelectedRunDetail = detail;
    }
    setToast(`Runtime canary ${definitionKey} completed.`, "success");
    await loadRuntimeStatusSummary(true);
  } catch (error) {
    runtimeStatusError = error instanceof Error ? error.message : "Failed to trigger canary.";
  } finally {
    runtimeStatusActionInFlightKey = null;
    render();
  }
}

function openPublishToProdDialog(dialog: PublishToProdDialogState): void {
  if (publishToProdSubmitting) {
    return;
  }
  publishToProdDialog = dialog;
  render();
}

function closePublishToProdDialog(): void {
  publishToProdDialog = null;
  publishToProdSubmitting = false;
  render();
}

async function confirmPublishToProdDialog(): Promise<void> {
  if (!publishToProdDialog || publishToProdSubmitting) {
    return;
  }

  const dialogState = publishToProdDialog;
  publishToProdSubmitting = true;
  render();

  try {
    await promoteMfeVersion(
      dialogState.moduleKey,
      dialogState.moduleVersion,
      dialogState.sourceChannel,
      dialogState.targetChannel,
    );
  } finally {
    publishToProdSubmitting = false;
    publishToProdDialog = null;
    render();
  }
}

function persistMfeRegistryConfig(): void {
  writeStorageState(
    MFE_REGISTRY_STATE_KEY,
    JSON.stringify({
      baseUrl: mfeRegistryConfig.baseUrl,
      query: mfeRegistryConfig.query,
      channel: mfeRegistryConfig.channel,
      selectedModuleKey: mfeRegistryConfig.selectedModuleKey,
      pageSize: mfeRegistryConfig.pageSize,
      offset: mfeRegistryConfig.offset,
      versionPageSize: mfeRegistryConfig.versionPageSize,
      versionOffset: mfeRegistryConfig.versionOffset,
    }),
  );
}

function persistAuthGatewayConfig(): void {
  writeStorageState(
    AUTH_GATEWAY_STATE_KEY,
    JSON.stringify({
      baseUrl: authGatewayConfig.baseUrl,
      appsPath: authGatewayConfig.appsPath,
      appPath: authGatewayConfig.appPath,
      upsertPath: authGatewayConfig.upsertPath,
      deleteOwnedPath: authGatewayConfig.deleteOwnedPath,
    }),
  );
}

function normalizeBasePath(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return fallback;
  }
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function sanitizeConfiguredBaseUrl(rawBaseUrl: string): string {
  const trimmed = rawBaseUrl.trim();
  if (!trimmed) {
    return "";
  }

  const isLocalDefaultBase = trimmed.includes("localhost:8787") || trimmed.includes("127.0.0.1:8787");
  const allowLocalBaseOverride = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  if (isLocalDefaultBase && !allowLocalBaseOverride) {
    return "";
  }

  return trimmed.replace(/\/+$/, "");
}

function getRegistryBaseUrl(): string {
  const trimmed = sanitizeConfiguredBaseUrl(mfeRegistryConfig.baseUrl);
  if (!trimmed) {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return window.location.origin;
    }
    return "";
  }
  return trimmed.replace(/\/+$/, "");
}

function getConfiguredRegistryBaseUrl(): string {
  const baseUrl = getRegistryBaseUrl();
  if (!baseUrl) {
    throw new Error(
      "Module registry base URL is not configured. Set moduleRegistry.baseUrl in module props.",
    );
  }
  return baseUrl;
}

function getConfiguredAuthGatewayBaseUrl(): string {
  const configured = sanitizeConfiguredBaseUrl(authGatewayConfig.baseUrl);
  if (configured) {
    return configured;
  }

  if (DEFAULT_AUTH_GATEWAY_BASE_URL) {
    return DEFAULT_AUTH_GATEWAY_BASE_URL;
  }

  throw new Error("Auth gateway base URL is not configured.");
}

function isAuthGatewayConfigured(): boolean {
  return Boolean(
    sanitizeConfiguredBaseUrl(authGatewayConfig.baseUrl) ||
      DEFAULT_AUTH_GATEWAY_BASE_URL,
  );
}

let editingAuthAccountId: string | null = null;
let mfeSearchDebounceHandle: number | null = null;

let appRoot = document.getElementById("app") as HTMLElement | null;
let activeContractRuntime: ShellRuntimeV1 | undefined;
let activeContractAuthSnapshot: AuthSnapshot | null = null;
let activeContractAuthUnsubscribe: (() => void) | null = null;
let contractPlatformGraphqlActiveReported = false;
let contractVmStatsGraphqlActiveReported = false;
let contractVmStatsHttpActiveReported = false;
let contractRuntimeStatusGraphqlActiveReported = false;
let contractCloudBillingGraphqlActiveReported = false;
let contractNotificationsActiveReported = false;
if (appRoot !== null && !(appRoot instanceof HTMLElement)) {
  throw new Error("Unable to initialize app root");
}

function contractCapabilityAvailable(runtime: ShellRuntimeV1, name: string): boolean {
  const capability = runtime.capabilities.find((entry) => entry.name === name);
  return Boolean(capability && capability.available !== false);
}

const REQUIRED_CONTRACT_CAPABILITIES = [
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
] as const;

function requireContractRuntime(): ShellRuntimeV1 {
  if (!activeContractRuntime) {
    throw new Error("The internal operations MFE requires a shell contract runtime.");
  }
  return activeContractRuntime;
}

function requireContractCapability(runtime: ShellRuntimeV1, name: string): void {
  if (!contractCapabilityAvailable(runtime, name)) {
    throw new Error(`The internal operations MFE requires the '${name}' shell capability.`);
  }
}

function assertRequiredContractCapabilities(runtime: ShellRuntimeV1): void {
  for (const capability of REQUIRED_CONTRACT_CAPABILITIES) {
    requireContractCapability(runtime, capability);
  }
}

function authSnapshotKey(snapshot: AuthSnapshot | null): string {
  if (!snapshot) {
    return "unavailable";
  }
  return [
    snapshot.status,
    snapshot.subject ?? "",
    snapshot.sessionId ?? "",
    snapshot.expiresAt ?? "",
    [...snapshot.roles].sort().join(","),
    [...snapshot.permissions].sort().join(","),
  ].join(":");
}

function setContractAuthSnapshot(snapshot: AuthSnapshot, source: "initial" | "subscription"): void {
  const previous = activeContractAuthSnapshot;
  const changed = authSnapshotKey(previous) !== authSnapshotKey(snapshot);
  activeContractAuthSnapshot = snapshot;
  contractPlatformGraphqlActiveReported = false;
  contractVmStatsGraphqlActiveReported = false;
  contractVmStatsHttpActiveReported = false;
  contractRuntimeStatusGraphqlActiveReported = false;
  contractCloudBillingGraphqlActiveReported = false;
  contractNotificationsActiveReported = false;

  if (changed && previous) {
    void invalidateContractAdministrativeCaches("auth_snapshot_changed");
    if (activeContractRuntime) {
      void hydrateContractStorage(activeContractRuntime, activeMountRawProps);
    }
  }

  if (changed) {
    activeContractRuntime?.services.telemetry.event("mfe.internal.operations.auth_snapshot_changed", {
      source,
      status: snapshot.status,
      hasSubject: Boolean(snapshot.subject),
      roleCount: snapshot.roles.length,
      permissionCount: snapshot.permissions.length,
    });
  }
}

function readContractAuthSnapshot(): AuthSnapshot {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "auth");
  if (activeContractAuthSnapshot) {
    return activeContractAuthSnapshot;
  }
  const snapshot = runtime.services.auth.getSnapshot();
  setContractAuthSnapshot(snapshot, "initial");
  return snapshot;
}

function installContractAuthBridge(runtime: ShellRuntimeV1): void {
  activeContractAuthUnsubscribe?.();
  activeContractAuthUnsubscribe = null;
  activeContractAuthSnapshot = null;
  contractPlatformGraphqlActiveReported = false;
  contractVmStatsGraphqlActiveReported = false;
  contractVmStatsHttpActiveReported = false;
  contractRuntimeStatusGraphqlActiveReported = false;
  contractCloudBillingGraphqlActiveReported = false;
  contractNotificationsActiveReported = false;

  requireContractCapability(runtime, "auth");
  readContractAuthSnapshot();
  activeContractAuthUnsubscribe = runtime.services.auth.subscribe((snapshot) => {
    if (activeContractRuntime === runtime) {
      setContractAuthSnapshot(snapshot, "subscription");
    }
  });
}

function uninstallContractAuthBridge(): void {
  activeContractAuthUnsubscribe?.();
  activeContractAuthUnsubscribe = null;
  activeContractAuthSnapshot = null;
  contractPlatformGraphqlActiveReported = false;
  contractVmStatsGraphqlActiveReported = false;
  contractVmStatsHttpActiveReported = false;
  contractRuntimeStatusGraphqlActiveReported = false;
  contractCloudBillingGraphqlActiveReported = false;
  contractNotificationsActiveReported = false;
}

const PREVIEW_STYLE_TAG_ID = "internal-operations-mfe-styles";
const TOUCH_NAV_PORTAL_ID = "internal-operations-touch-nav";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function getCspStyleNonce(): string | null {
  if (document.currentScript instanceof HTMLScriptElement && document.currentScript.nonce) {
    const currentNonce = document.currentScript.nonce.trim();
    if (currentNonce) {
      return currentNonce;
    }
  }

  const scriptsWithNonce = document.querySelectorAll<HTMLScriptElement>("script[nonce]");
  for (const script of scriptsWithNonce) {
    const nonce = script.nonce?.trim();
    if (nonce) {
      return nonce;
    }
  }
  return null;
}

const CONTRACT_NAVIGATION_VIEW_QUERY = "function";
const INTERNAL_APP_TITLE = "Suncoast Management App";
const USER_PREFERENCES_OPEN_EVENTS = [
  "suncoast:user-preferences:open",
  "internal-application-mfe:preferences:open",
] as const;
type FunctionNavigationMode = "touch" | "desktop";

let cachedShellNavigationMode: FunctionNavigationMode | null = null;
let userPreferencesOpenListener: (() => void) | null = null;
let userPreferencesOpenListenerCount = 0;
let activeContractDeviceSnapshot: DeviceSnapshot | null = null;
let activeContractNetworkSnapshot: NetworkSnapshot | null = null;
let activeContractDeviceUnsubscribe: (() => void) | null = null;
let activeContractNetworkUnsubscribe: (() => void) | null = null;
let activeContractNavigationUnsubscribe: (() => void) | null = null;
let activeContractNotificationUnsubscribe: (() => void) | null = null;
let contractDeviceActiveReported = false;
let contractNetworkActiveReported = false;
let contractNavigationActiveReported = false;
let contractToastsActiveReported = false;
let networkStatusToastSequence = 0;
let contractStorageHydrated = false;
let contractStorageHydrationSequence = 0;
let contractStorageMutationGeneration = 0;
let contractPreferencesWriteChain: Promise<void> | null = null;
let contractPreferencesHydratedIdentityKey: string | null = null;
let contractStorageActiveReported = false;
let contractCacheActiveReported = false;
let contractSyncPolicyReported = false;
let contractSyncReceipts: SyncReceipt[] = [];
let contractSyncLoading = false;
let contractSyncLoaded = false;
let contractSyncMessage = "";
let activeContractSyncUnsubscribe: (() => void) | null = null;
let contractOperationReceipts: OperationReceipt[] = [];
let contractOperationsLoading = false;
let contractOperationsLoaded = false;
let contractOperationsMessage = "";
let contractOperationActionInFlight = false;
let contractOperationsNextCursor: string | undefined;
let contractOperationsHasMore = false;
let activeContractOperationsWatch: RealtimeSubscription | null = null;
let activeContractRealtimeSubscription: RealtimeSubscription | null = null;
let contractRealtimeState: ReturnType<RealtimeSubscription["getState"]> = "closed";
let contractRealtimeMessages: JsonValue[] = [];
let contractRealtimeMessage = "Connect to receive a shell-owned server-sent event every five seconds.";
let contractRealtimeConnecting = false;
let activeMountRawProps: MfeManagerProps | Record<string, unknown> | null | undefined;
const contractStorageWriteChains = new Map<string, Promise<void>>();

function navigationModeFromDeviceSnapshot(snapshot: DeviceSnapshot): FunctionNavigationMode {
  if (snapshot.formFactor === "phone" || snapshot.formFactor === "tablet" || snapshot.pointer === "coarse") {
    return "touch";
  }
  return "desktop";
}

function readShellNavigationMode(): FunctionNavigationMode {
  if (cachedShellNavigationMode) {
    return cachedShellNavigationMode;
  }
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "device");
  const snapshot = activeContractDeviceSnapshot ?? runtime.services.device.getSnapshot();
  activeContractDeviceSnapshot = snapshot;
  cachedShellNavigationMode = navigationModeFromDeviceSnapshot(snapshot);
  return cachedShellNavigationMode;
}

function getFunctionNavigationMode(): FunctionNavigationMode {
  return readShellNavigationMode();
}

function viewTitle(view: ViewId): string {
  const label = NAV_ITEMS.find((item) => item.id === view)?.label ?? (view === "preferences" ? "Preferences" : "Overview");
  return `${label} | ${INTERNAL_APP_TITLE}`;
}

function navigationViewFromTarget(target: NavigationTarget): ViewId | null {
  const value = target.query?.[CONTRACT_NAVIGATION_VIEW_QUERY];
  const candidate = Array.isArray(value) ? value[value.length - 1] : value;
  return isView(candidate) ? candidate : null;
}

function applyContractNavigationTarget(target: NavigationTarget): void {
  const view = navigationViewFromTarget(target);
  if (!view) return;
  activeContractRuntime?.services.navigation.setTitle(viewTitle(view));
  if (view !== state.activeView) setView(view, { syncNavigation: false });
}

const NETWORK_STATUS_TOAST_KEY = "internal-network-status";

async function syncNetworkStatusToast(
  runtime: ShellRuntimeV1,
  snapshot: NetworkSnapshot,
  announceRecovery: boolean,
): Promise<void> {
  const sequence = ++networkStatusToastSequence;
  const existing = runtime.services.toasts.getSnapshot().find(
    (toast) => toast.dedupeKey === NETWORK_STATUS_TOAST_KEY,
  );

  if (snapshot.online === false) {
    const shown = await runtime.services.toasts.show({
      tone: "warning",
      subject: "You are offline",
      body: "Existing information may remain visible, but live data and administrative actions require a connection.",
      persistent: true,
      dedupeKey: NETWORK_STATUS_TOAST_KEY,
      ariaLive: "polite",
    }, { signal: runtime.signal });
    if (!shown.ok) {
      runtime.services.telemetry.error(shown.error, {
        capability: "toasts",
        action: "show-network-status",
      });
      return;
    }
    if (
      activeContractRuntime !== runtime
      || (sequence !== networkStatusToastSequence && activeContractNetworkSnapshot?.online !== false)
    ) {
      await runtime.services.toasts.dismiss(shown.value.id);
    }
    return;
  }

  if (existing) {
    const dismissed = await runtime.services.toasts.dismiss(existing.id);
    if (!dismissed.ok && dismissed.error.code !== "NOT_FOUND") {
      runtime.services.telemetry.error(dismissed.error, {
        capability: "toasts",
        action: "dismiss-network-status",
      });
    }
  }
  if (announceRecovery && sequence === networkStatusToastSequence && activeContractRuntime === runtime) {
    setToast("Live data and administrative actions are available again.", "success", {
      subject: "Connection restored",
      dedupeKey: "internal-network-restored",
    });
  }
}

function installContractExperienceBridge(runtime: ShellRuntimeV1): void {
  uninstallContractExperienceBridge();
  requireContractCapability(runtime, "toasts");
  if (!contractToastsActiveReported) {
    contractToastsActiveReported = true;
    runtime.services.telemetry.event("mfe.internal.operations.contract_toasts_active", {
      service: "toasts",
      presentationOwner: "shell",
      localToastFallback: false,
    });
  }
  requireContractCapability(runtime, "device");
  activeContractDeviceSnapshot = runtime.services.device.getSnapshot();
  cachedShellNavigationMode = null;
  activeContractDeviceUnsubscribe = runtime.services.device.subscribe((snapshot) => {
    if (activeContractRuntime !== runtime) return;
    const previousMode = activeContractDeviceSnapshot
      ? navigationModeFromDeviceSnapshot(activeContractDeviceSnapshot)
      : null;
    activeContractDeviceSnapshot = snapshot;
    cachedShellNavigationMode = null;
    if (previousMode !== navigationModeFromDeviceSnapshot(snapshot)) {
      render();
    }
  });
  if (!contractDeviceActiveReported) {
    contractDeviceActiveReported = true;
    runtime.services.telemetry.event("mfe.internal.operations.contract_device_active", {
      formFactor: activeContractDeviceSnapshot.formFactor,
      pointer: activeContractDeviceSnapshot.pointer,
    });
  }

  requireContractCapability(runtime, "network");
  activeContractNetworkSnapshot = runtime.services.network.getSnapshot();
  void syncNetworkStatusToast(runtime, activeContractNetworkSnapshot, false);
  activeContractNetworkUnsubscribe = runtime.services.network.subscribe((snapshot) => {
    if (activeContractRuntime !== runtime) return;
    const previous = activeContractNetworkSnapshot;
    activeContractNetworkSnapshot = snapshot;
    if (
      !previous
      || previous.online !== snapshot.online
      || previous.effectiveType !== snapshot.effectiveType
      || previous.saveData !== snapshot.saveData
    ) {
      runtime.services.telemetry.event("mfe.internal.operations.contract_network_changed", {
        online: snapshot.online,
        effectiveType: snapshot.effectiveType ?? "unknown",
        saveData: snapshot.saveData ?? false,
      });
      void syncNetworkStatusToast(runtime, snapshot, previous?.online === false && snapshot.online);
      render();
    }
  });
  if (!contractNetworkActiveReported) {
    contractNetworkActiveReported = true;
    runtime.services.telemetry.event("mfe.internal.operations.contract_network_active", {
      online: activeContractNetworkSnapshot.online,
      effectiveType: activeContractNetworkSnapshot.effectiveType ?? "unknown",
      saveData: activeContractNetworkSnapshot.saveData ?? false,
    });
  }

  requireContractCapability(runtime, "navigation");
  const target = runtime.services.navigation.current();
  applyContractNavigationTarget(target);
  runtime.services.navigation.setTitle(viewTitle(state.activeView));
  activeContractNavigationUnsubscribe = runtime.services.navigation.subscribe((nextTarget) => {
    if (activeContractRuntime === runtime) applyContractNavigationTarget(nextTarget);
  });
  if (!navigationViewFromTarget(target)) {
    void runtime.services.navigation.navigate({
      ...target,
      query: {
        ...(target.query ?? {}),
        [CONTRACT_NAVIGATION_VIEW_QUERY]: state.activeView,
      },
    }, { replace: true }).then((result) => {
      if (!result.ok) {
        runtime.services.telemetry.error(result.error, {
          capability: "navigation",
          action: "initialize",
          view: state.activeView,
        });
      }
    });
  }
  if (!contractNavigationActiveReported) {
    contractNavigationActiveReported = true;
    runtime.services.telemetry.event("mfe.internal.operations.contract_navigation_active", {
      route: target.route,
      view: state.activeView,
      queryKey: CONTRACT_NAVIGATION_VIEW_QUERY,
    });
  }

  requireContractCapability(runtime, "cache");
  if (!contractCacheActiveReported) {
    contractCacheActiveReported = true;
    runtime.services.telemetry.event("mfe.internal.operations.contract_cache_policy_active", {
      authenticatedData: "network-only",
      invalidatesOnAuthChange: true,
    });
  }

  requireContractCapability(runtime, "sync");
  activeContractSyncUnsubscribe = runtime.services.sync.subscribe((receipt) => {
    if (activeContractRuntime !== runtime) return;
    const existingIndex = contractSyncReceipts.findIndex((entry) => entry.operationId === receipt.operationId);
    if (existingIndex >= 0) contractSyncReceipts[existingIndex] = receipt;
    else contractSyncReceipts = [receipt, ...contractSyncReceipts];
    if (state.activeView === "sync-lab") render();
  });
  void refreshContractSyncReceipts(false);
  if (!contractSyncPolicyReported) {
    contractSyncPolicyReported = true;
    runtime.services.telemetry.event("mfe.internal.operations.contract_sync_policy_active", {
      capabilityAvailable: true,
      automaticReplay: "declared-read-and-idempotent-write-only",
      administrativeMutations: "excluded-unless-explicitly-declared",
      destructiveOperations: "foreground-confirmation-only",
    });
  }

  requireContractCapability(runtime, "operations");
  runtime.services.telemetry.event("mfe.internal.operations.contract_operations_policy_active", {
    capabilityAvailable: true,
    handler: "platform-test-worker",
    protocol: "1.7.0",
    observation: "filtered-multi-operation-watch",
    history: "cursor-paginated",
    operationTypes: [
      "internal.operation.probe.echo",
      "internal.operation.probe.delay",
      "internal.operation.probe.failure",
      "internal.platform.app-deployment.queue",
      "internal.platform.app-destroy.queue",
      "internal.platform.notification.queue",
      "internal.platform.runtime-canary.run",
    ],
  });
  void startContractOperationsWatch();

  requireContractCapability(runtime, "notifications");
  activeContractNotificationUnsubscribe = runtime.services.notifications.subscribe(() => {
    if (activeContractRuntime !== runtime || state.activeView !== "preferences") return;
    void loadPreferenceBrowserSubscriptions(true, true);
  });

  requireContractCapability(runtime, "realtime");
  runtime.services.telemetry.event("mfe.internal.operations.contract_realtime_policy_active", {
    capabilityAvailable: true,
    target: "platform-graphql",
    transport: "graphql-ws",
    channel: "InternalRealtimeProbe",
  });

}

function uninstallContractExperienceBridge(): void {
  if (activeContractRuntime && contractCapabilityAvailable(activeContractRuntime, "navigation")) {
    activeContractRuntime.services.navigation.setDirtyState({ dirty: false });
  }
  activeContractDeviceUnsubscribe?.();
  activeContractNetworkUnsubscribe?.();
  activeContractNavigationUnsubscribe?.();
  activeContractNotificationUnsubscribe?.();
  activeContractSyncUnsubscribe?.();
  void activeContractOperationsWatch?.close("module-unmount");
  activeContractOperationsWatch = null;
  void activeContractRealtimeSubscription?.close("module-unmount");
  activeContractDeviceUnsubscribe = null;
  activeContractNetworkUnsubscribe = null;
  activeContractNavigationUnsubscribe = null;
  activeContractNotificationUnsubscribe = null;
  activeContractSyncUnsubscribe = null;
  activeContractRealtimeSubscription = null;
  activeContractDeviceSnapshot = null;
  activeContractNetworkSnapshot = null;
  networkStatusToastSequence += 1;
  cachedShellNavigationMode = null;
  contractDeviceActiveReported = false;
  contractNetworkActiveReported = false;
  contractNavigationActiveReported = false;
  contractToastsActiveReported = false;
  contractStorageActiveReported = false;
  contractCacheActiveReported = false;
  contractSyncPolicyReported = false;
  contractSyncReceipts = [];
  contractSyncLoading = false;
  contractSyncLoaded = false;
  contractSyncMessage = "";
  contractOperationReceipts = [];
  contractOperationsLoading = false;
  contractOperationsLoaded = false;
  contractOperationsMessage = "";
  contractOperationActionInFlight = false;
  contractRealtimeState = "closed";
  contractRealtimeMessages = [];
  contractRealtimeMessage = "Connect to receive a shell-owned server-sent event every five seconds.";
  contractRealtimeConnecting = false;
}

function syncContractNavigation(view: ViewId): void {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "navigation");

  try {
    runtime.services.navigation.setTitle(viewTitle(view));
    const current = runtime.services.navigation.current();
    if (navigationViewFromTarget(current) === view) return;
    void runtime.services.navigation.navigate({
      ...current,
      query: {
        ...(current.query ?? {}),
        [CONTRACT_NAVIGATION_VIEW_QUERY]: view,
      },
    }).then((result) => {
      if (!result.ok) {
        runtime.services.telemetry.error(result.error, {
          capability: "navigation",
          action: "navigate",
          view,
        });
      }
    });
  } catch (error) {
    runtime.services.telemetry.error(error, {
      capability: "navigation",
      action: "navigate",
      view,
    });
  }
}

function contractWorkInProgressReason(): string | null {
  if (publishToProdSubmitting) return "A module promotion is in progress.";
  if (platformOperationInFlightKey) return "A platform application operation is in progress.";
  if (platformDeploySecretsSaving) return "Platform deployment secrets are being saved.";
  if (runtimeStatusActionInFlightKey) return "A runtime status action is in progress.";
  if (platformNotificationTestStatus === "sending") return "A notification delivery test is in progress.";
  if (contractOperationActionInFlight) return "A durable operation action is being submitted.";
  return null;
}

function syncContractDirtyState(): void {
  const runtime = activeContractRuntime;
  if (!runtime || !contractCapabilityAvailable(runtime, "navigation")) return;
  const reason = contractWorkInProgressReason();
  runtime.services.navigation.setDirtyState({
    dirty: Boolean(reason),
    ...(reason ? { reason } : {}),
  });
}

function handleUserPreferencesOpenEvent(): void {
  setView("preferences");
}

function installUserPreferencesOpenListener(): void {
  if (typeof window === "undefined") {
    return;
  }
  if (!userPreferencesOpenListener) {
    userPreferencesOpenListener = handleUserPreferencesOpenEvent;
    for (const eventName of USER_PREFERENCES_OPEN_EVENTS) {
      window.addEventListener(eventName, userPreferencesOpenListener);
    }
    userPreferencesOpenListenerCount = 1;
    return;
  }
  userPreferencesOpenListenerCount += 1;
}

function uninstallUserPreferencesOpenListener(): void {
  if (typeof window === "undefined" || !userPreferencesOpenListener) {
    return;
  }
  userPreferencesOpenListenerCount = Math.max(0, userPreferencesOpenListenerCount - 1);
  if (userPreferencesOpenListenerCount > 0) {
    return;
  }
  for (const eventName of USER_PREFERENCES_OPEN_EVENTS) {
    window.removeEventListener(eventName, userPreferencesOpenListener);
  }
  userPreferencesOpenListener = null;
}

function applyPreviewStyles(): void {
  let styleElement = document.getElementById(PREVIEW_STYLE_TAG_ID);
  const nonce = getCspStyleNonce();
  if (styleElement instanceof HTMLStyleElement) {
    if (nonce) {
      styleElement.setAttribute("nonce", nonce);
    }
    styleElement.textContent = INTERNAL_OPERATIONS_UI_STYLES;
    return;
  }

  styleElement = document.createElement("style");
  styleElement.id = PREVIEW_STYLE_TAG_ID;
  if (nonce) {
    styleElement.setAttribute("nonce", nonce);
  }
  styleElement.textContent = INTERNAL_OPERATIONS_UI_STYLES;
  document.head.appendChild(styleElement);
}

export type InternalOperationsAppHandle = {
  ready: Promise<void>;
  update: (rawProps: MfeManagerProps | Record<string, unknown> | null | undefined) => void;
  unmount: () => void;
};

type PlatformDeployProps = {
  graphqlEndpoint?: string;
  graphql_endpoint?: string;
  defaultDomain?: string;
  default_domain?: string;
  defaultCloudProvider?: string;
  default_cloud_provider?: string;
  defaultDeploymentStrategy?: string;
  default_deployment_strategy?: string;
  defaultTemplateSourceRepo?: string;
  default_template_source_repo?: string;
  defaultTemplateRef?: string;
  default_template_ref?: string;
  productionHostnamePattern?: string;
  production_hostname_pattern?: string;
  previewHostnamePattern?: string;
  preview_hostname_pattern?: string;
  requestTimeoutMs?: number;
  request_timeout_ms?: number;
  notificationBrowserSubscriptionSearchActionName?: string;
  notification_browser_subscription_search_action_name?: string;
  notificationBrowserSubscriptionBrowseActionName?: string;
  notification_browser_subscription_browse_action_name?: string;
  notificationBrowserSubscriptionStatsActionName?: string;
  notification_browser_subscription_stats_action_name?: string;
  notificationFallbackChannels?: string | string[];
  notification_fallback_channels?: string | string[];
};

type MfeManagerProps = {
  moduleRegistry?: {
    baseUrl?: string;
    base_url?: string;
    defaultChannel?: string;
    default_channel?: string;
    query?: string;
    q?: string;
    moduleListPath?: string;
    moduleDetailsPath?: string;
    publishPath?: string;
    promotePath?: string;
  };
  module_registry?: {
    baseUrl?: string;
    defaultChannel?: string;
    query?: string;
    moduleListPath?: string;
    moduleDetailsPath?: string;
    publishPath?: string;
    promotePath?: string;
  };
  authGateway?: {
    baseUrl?: string;
    appsPath?: string;
    appPath?: string;
    upsertPath?: string;
    deleteOwnedPath?: string;
  };
  auth_gateway?: {
    baseUrl?: string;
    appsPath?: string;
    appPath?: string;
    upsertPath?: string;
    deleteOwnedPath?: string;
  };
  vmStats?: {
    baseUrl?: string;
    base_url?: string;
    systemsPath?: string;
    systems_path?: string;
    snapshotPath?: string;
    snapshot_path?: string;
    actionPath?: string;
    action_path?: string;
    hasuraActionName?: string;
    hasura_action_name?: string;
    hasuraActionCandidates?: string | string[];
    hasura_action_candidates?: string | string[];
    requestTimeoutMs?: number;
    request_timeout_ms?: number;
    sections?: string;
    useGraphql?: boolean;
    use_graphql?: boolean;
  };
  vm_stats?: {
    baseUrl?: string;
    base_url?: string;
    systemsPath?: string;
    systems_path?: string;
    snapshotPath?: string;
    snapshot_path?: string;
    actionPath?: string;
    action_path?: string;
    hasuraActionName?: string;
    hasura_action_name?: string;
    hasuraActionCandidates?: string | string[];
    hasura_action_candidates?: string | string[];
    requestTimeoutMs?: number;
    request_timeout_ms?: number;
    sections?: string;
    useGraphql?: boolean;
    use_graphql?: boolean;
  };
  runtimeStatus?: {
    hasuraActionName?: string;
    hasura_action_name?: string;
    hasuraActionCandidates?: string | string[];
    hasura_action_candidates?: string | string[];
    requestTimeoutMs?: number;
    request_timeout_ms?: number;
  };
  runtime_status?: {
    hasuraActionName?: string;
    hasura_action_name?: string;
    hasuraActionCandidates?: string | string[];
    hasura_action_candidates?: string | string[];
    requestTimeoutMs?: number;
    request_timeout_ms?: number;
  };
  cloudBilling?: {
    baseUrl?: string;
    base_url?: string;
    summaryPath?: string;
    summary_path?: string;
    services?: string | string[];
    serviceIds?: string | string[];
    service_ids?: string | string[];
    currency?: string;
    lookbackDays?: number;
    lookback_days?: number;
    requestTimeoutMs?: number;
    request_timeout_ms?: number;
    allowLocalFallback?: boolean;
    allow_local_fallback?: boolean;
  };
  cloud_billing?: {
    baseUrl?: string;
    base_url?: string;
    summaryPath?: string;
    summary_path?: string;
    services?: string | string[];
    serviceIds?: string | string[];
    service_ids?: string | string[];
    currency?: string;
    lookbackDays?: number;
    lookback_days?: number;
    requestTimeoutMs?: number;
    request_timeout_ms?: number;
    allowLocalFallback?: boolean;
    allow_local_fallback?: boolean;
  };
  platformDeploy?: PlatformDeployProps;
  platform_deploy?: PlatformDeployProps;
};

function setModuleRegistryConfigFromProps(rawProps: unknown): void {
  const moduleProps = asRecord(rawProps);
  const moduleRegistry =
    firstRecordValue(moduleProps, ["moduleRegistry", "module_registry", "registry", "registryConfig", "moduleConfig"]) ??
    asStringRecord(moduleProps?.properties) ??
    null;

  if (!moduleRegistry) {
    persistMfeRegistryConfig();
    return;
  }

  const isSelfHosted = asString(moduleRegistry.baseUrl);
  const isSelfHostedSnake = asString(moduleRegistry.base_url);
  const baseUrl = sanitizeConfiguredBaseUrl(isSelfHosted);
  const snakeBaseUrl = sanitizeConfiguredBaseUrl(isSelfHostedSnake);
  if (baseUrl) {
    setConfigValue("baseUrl", baseUrl);
  } else if (snakeBaseUrl) {
    setConfigValue("baseUrl", snakeBaseUrl);
  }

  const defaultChannel = asString(moduleRegistry.defaultChannel);
  const snakeDefaultChannel = asString(moduleRegistry.default_channel);
  if (isRegistryChannel(defaultChannel)) {
    setConfigValue("channel", defaultChannel);
  } else if (isRegistryChannel(snakeDefaultChannel)) {
    setConfigValue("channel", snakeDefaultChannel);
  }

  const query = asString(moduleRegistry.query);
  const snakeQuery = asString(moduleRegistry.q);
  if (query) {
    setConfigValue("query", query);
  } else if (snakeQuery) {
    setConfigValue("query", snakeQuery);
  }

  persistMfeRegistryConfig();
}

function setAuthGatewayConfigValue(name: keyof AuthGatewayBackendConfig, value: string): void {
  authGatewayConfig = {
    ...authGatewayConfig,
    [name]: value,
  };
}

function normalizeAuthGatewayBackendPath(
  value: string | undefined,
  fallback: string,
): string {
  return normalizeBasePath(value ?? "", fallback);
}

function setAuthGatewayConfigFromProps(rawProps: unknown): void {
  const moduleProps = asRecord(rawProps);
  const authGateway =
    firstRecordValue(moduleProps, ["authGateway", "auth_gateway", "authGatewayConfig", "authGatewayBackend", "authBackend"]) ??
    asRecord(moduleProps?.authGateway) ??
    asRecord(moduleProps?.auth_gateway) ??
    null;

  const source = authGateway;
  if (!source) {
    persistAuthGatewayConfig();
    return;
  }

  const baseUrl = sanitizeConfiguredBaseUrl(asString(source.baseUrl));
  if (baseUrl) {
    setAuthGatewayConfigValue("baseUrl", baseUrl);
  } else {
    setAuthGatewayConfigValue(
      "baseUrl",
      DEFAULT_AUTH_GATEWAY_BASE_URL,
    );
  }

  const sourceAppsPath = asString((source as { appsPath?: unknown }).appsPath);
  if (sourceAppsPath) {
    setAuthGatewayConfigValue("appsPath", normalizeAuthGatewayBackendPath(sourceAppsPath, authGatewayConfig.appsPath));
  }

  const sourceAppPath = asString((source as { appPath?: unknown }).appPath);
  if (sourceAppPath) {
    setAuthGatewayConfigValue("appPath", normalizeAuthGatewayBackendPath(sourceAppPath, authGatewayConfig.appPath));
  }

  const sourceUpsertPath = asString((source as { upsertPath?: unknown }).upsertPath);
  if (sourceUpsertPath) {
    setAuthGatewayConfigValue("upsertPath", normalizeAuthGatewayBackendPath(sourceUpsertPath, authGatewayConfig.upsertPath));
  }

  const sourceDeleteOwnedPath = asString((source as { deleteOwnedPath?: unknown }).deleteOwnedPath);
  if (sourceDeleteOwnedPath) {
    setAuthGatewayConfigValue(
      "deleteOwnedPath",
      normalizeAuthGatewayBackendPath(sourceDeleteOwnedPath, authGatewayConfig.deleteOwnedPath),
    );
  }

  persistAuthGatewayConfig();
}

function persistVmStatsConfig(): void {
  writeStorageState(
    VM_STATS_CONFIG_STATE_KEY,
    JSON.stringify({
      baseUrl: vmStatsConfig.baseUrl,
      systemsPath: vmStatsConfig.systemsPath,
      snapshotPath: vmStatsConfig.snapshotPath,
      actionPath: vmStatsConfig.actionPath,
      graphqlEndpoint: vmStatsConfig.graphqlEndpoint,
      hasuraActionName: vmStatsConfig.hasuraActionName,
      hasuraActionCandidates: vmStatsConfig.hasuraActionCandidates,
      requestTimeoutMs: vmStatsConfig.requestTimeoutMs,
      sections: vmStatsConfig.sections,
      useGraphql: vmStatsConfig.useGraphql,
    }),
  );
}

function persistRuntimeStatusConfig(): void {
  writeStorageState(
    RUNTIME_STATUS_CONFIG_STATE_KEY,
    JSON.stringify({
      hasuraActionName: runtimeStatusConfig.hasuraActionName,
      hasuraActionCandidates: runtimeStatusConfig.hasuraActionCandidates,
      requestTimeoutMs: runtimeStatusConfig.requestTimeoutMs,
    }),
  );
}

function persistCloudBillingConfig(): void {
  writeStorageState(
    CLOUD_BILLING_CONFIG_STATE_KEY,
    JSON.stringify({
      baseUrl: cloudBillingConfig.baseUrl,
      summaryPath: cloudBillingConfig.summaryPath,
      graphqlEndpoint: cloudBillingConfig.graphqlEndpoint,
      hasuraActionName: cloudBillingConfig.hasuraActionName,
      hasuraActionCandidates: cloudBillingConfig.hasuraActionCandidates,
      services: cloudBillingConfig.services,
      currency: cloudBillingConfig.currency,
      lookbackDays: cloudBillingConfig.lookbackDays,
      requestTimeoutMs: cloudBillingConfig.requestTimeoutMs,
      allowLocalFallback: cloudBillingConfig.allowLocalFallback,
    }),
  );
}

function persistPlatformManagementConfig(): void {
  writeStorageState(
    PLATFORM_MANAGEMENT_CONFIG_STATE_KEY,
    JSON.stringify({
      graphqlEndpoint: platformManagementConfig.graphqlEndpoint,
      defaultDomain: platformManagementConfig.defaultDomain,
      defaultCloudProvider: platformManagementConfig.defaultCloudProvider,
      defaultDeploymentStrategy: platformManagementConfig.defaultDeploymentStrategy,
      defaultTemplateSourceRepo: platformManagementConfig.defaultTemplateSourceRepo,
      defaultTemplateRef: platformManagementConfig.defaultTemplateRef,
      productionHostnamePattern: platformManagementConfig.productionHostnamePattern,
      previewHostnamePattern: platformManagementConfig.previewHostnamePattern,
      requestTimeoutMs: platformManagementConfig.requestTimeoutMs,
      notificationBrowserSubscriptionSearchActionName: platformManagementConfig.notificationBrowserSubscriptionSearchActionName,
      notificationBrowserSubscriptionBrowseActionName: platformManagementConfig.notificationBrowserSubscriptionBrowseActionName,
      notificationBrowserSubscriptionStatsActionName: platformManagementConfig.notificationBrowserSubscriptionStatsActionName,
      notificationFallbackChannels: platformManagementConfig.notificationFallbackChannels,
    }),
  );
}

function persistUserPreferences(): Promise<void> {
  contractStorageMutationGeneration += 1;
  return scheduleContractPreferencesWrite(JSON.stringify({
    ...userPreferences,
    notifications: {
      ...userPreferences.notifications,
      browserPushDeviceTarget: userPreferences.notifications.browserPushDeviceTarget,
    },
  }));
}

function getConfiguredNotificationPreferenceProviders(): PlatformNotificationPreferenceProvider[] {
  const configuredChannels = new Set<PlatformNotificationChannel>(
    PLATFORM_NOTIFICATION_TEST_PROVIDERS.map((provider) => provider.channel),
  );
  for (const channel of platformManagementConfig.notificationFallbackChannels) {
    configuredChannels.add(channel);
  }
  for (const channel of getSelectedOrganizationNotificationFallbackChannels()) {
    configuredChannels.add(channel);
  }
  return PLATFORM_NOTIFICATION_PREFERENCE_PROVIDERS.filter((provider) => configuredChannels.has(provider.channel));
}

function getNotificationPreferenceProviderByKey(
  key: PlatformNotificationPreferenceProviderKey | "",
  providers = getConfiguredNotificationPreferenceProviders(),
): PlatformNotificationPreferenceProvider | null {
  if (!key) {
    return null;
  }
  return providers.find((provider) => provider.key === key) ?? null;
}

function getDefaultNotificationPreferenceProvider(
  providers = getConfiguredNotificationPreferenceProviders(),
): PlatformNotificationPreferenceProvider {
  return (
    getNotificationPreferenceProviderByKey(DEFAULT_USER_PREFERENCES.notifications.primaryProviderKey, providers) ??
    providers[0] ??
    PLATFORM_NOTIFICATION_PREFERENCE_PROVIDERS[0]
  );
}

function resolveNotificationPreferences(): ResolvedNotificationPreferences {
  const providers = getConfiguredNotificationPreferenceProviders();
  const primaryProvider =
    getNotificationPreferenceProviderByKey(userPreferences.notifications.primaryProviderKey, providers) ??
    getDefaultNotificationPreferenceProvider(providers);
  const fallbackProvider =
    getNotificationPreferenceProviderByKey(userPreferences.notifications.fallbackProviderKey, providers);
  const providerOrder = dedupePreserveOrder(
    [
      primaryProvider.key,
      fallbackProvider && fallbackProvider.key !== primaryProvider.key ? fallbackProvider.key : "",
    ].filter(Boolean),
  ) as PlatformNotificationPreferenceProviderKey[];
  const channelOrder = dedupePreserveOrder(
    providerOrder
      .map((key) => getNotificationPreferenceProviderByKey(key, providers)?.channel ?? "")
      .filter(Boolean),
  ) as PlatformNotificationChannel[];
  const effectiveChannelOrder = channelOrder.length > 0 ? channelOrder : [primaryProvider.channel];
  const fallbackChannels = effectiveChannelOrder
    .slice(1)
    .filter(isNotificationFallbackChannel);

  return {
    primary_provider_key: primaryProvider.key,
    fallback_provider_key: fallbackProvider && fallbackProvider.key !== primaryProvider.key
      ? fallbackProvider.key
      : null,
    provider_order: providerOrder.length > 0 ? providerOrder : [primaryProvider.key],
    channel_order: effectiveChannelOrder,
    fallback_channels: fallbackChannels,
    browser_push_device_target: resolveUserNotificationDeviceTarget(
      userPreferences.notifications.browserPushDeviceTarget,
    ),
  };
}

function compareDateStringsByPreference(left: string, right: string): number {
  const leftValue = left || "";
  const rightValue = right || "";
  if (leftValue === rightValue) {
    return 0;
  }
  return userPreferences.sorting.searchResultsDateOrder === "oldest_first"
    ? leftValue.localeCompare(rightValue)
    : rightValue.localeCompare(leftValue);
}

function setVmStatsConfigFromProps(rawProps: unknown): void {
  const moduleProps = asRecord(rawProps);
  const properties = asRecord(moduleProps?.properties);
  const vmStats =
    firstRecordValue(moduleProps, [
      "vmStats",
      "vm_stats",
      "vmStatsConfig",
      "vm_stats_config",
      "vmStatsService",
      "vm_stats_service",
    ]) ??
    firstRecordValue(properties, [
      "vmStats",
      "vm_stats",
      "vmStatsConfig",
      "vm_stats_config",
      "vmStatsService",
      "vm_stats_service",
    ]) ??
    asRecord(moduleProps?.vmStats) ??
    asRecord(moduleProps?.vm_stats) ??
    asRecord(properties?.vmStats) ??
    asRecord(properties?.vm_stats) ??
    null;

  if (!vmStats) {
    persistVmStatsConfig();
    return;
  }

  const normalizedSource: Record<string, unknown> = {
    ...vmStats,
    baseUrl: asString(vmStats.baseUrl, asString(vmStats.base_url)),
    systemsPath: asString(vmStats.systemsPath, asString(vmStats.systems_path)),
    snapshotPath: asString(vmStats.snapshotPath, asString(vmStats.snapshot_path)),
    actionPath: asString(vmStats.actionPath, asString(vmStats.action_path)),
    graphqlEndpoint: asString(vmStats.graphqlEndpoint, asString(vmStats.graphql_endpoint)),
    hasuraActionName: asString(vmStats.hasuraActionName, asString(vmStats.hasura_action_name)),
    hasuraActionCandidates:
      vmStats.hasuraActionCandidates ?? vmStats.hasura_action_candidates,
    requestTimeoutMs: vmStats.requestTimeoutMs ?? vmStats.request_timeout_ms,
    sections: asString(vmStats.sections, ""),
    useGraphql: vmStats.useGraphql ?? vmStats.use_graphql,
  };

  const nextVmStatsConfig = parseVmStatsConfigFromSource(normalizedSource, vmStatsConfig);
  const hasGraphqlConfigChanged = nextVmStatsConfig.hasuraActionName !== vmStatsConfig.hasuraActionName
    || nextVmStatsConfig.useGraphql !== vmStatsConfig.useGraphql
    || !hasSameStringList(nextVmStatsConfig.hasuraActionCandidates, vmStatsConfig.hasuraActionCandidates);
  if (hasGraphqlConfigChanged) {
    discoveredVmStatsHasuraActionName = null;
    vmStatsGraphqlActionUnavailable = false;
    vmStatsActionDiscoveryAttemptMs = 0;
  }
  vmStatsConfig = nextVmStatsConfig;
  persistVmStatsConfig();
}

function setRuntimeStatusConfigFromProps(rawProps: unknown): void {
  const moduleProps = asRecord(rawProps);
  const properties = asRecord(moduleProps?.properties);
  const runtimeStatus =
    firstRecordValue(moduleProps, [
      "runtimeStatus",
      "runtime_status",
      "runtimeStatusConfig",
      "runtime_status_config",
      "runtimeStatusService",
      "runtime_status_service",
    ]) ??
    firstRecordValue(properties, [
      "runtimeStatus",
      "runtime_status",
      "runtimeStatusConfig",
      "runtime_status_config",
      "runtimeStatusService",
      "runtime_status_service",
    ]) ??
    asRecord(moduleProps?.runtimeStatus) ??
    asRecord(moduleProps?.runtime_status) ??
    asRecord(properties?.runtimeStatus) ??
    asRecord(properties?.runtime_status) ??
    null;

  if (!runtimeStatus) {
    persistRuntimeStatusConfig();
    return;
  }

  const nextRuntimeStatusConfig = parseRuntimeStatusConfigFromSource(runtimeStatus, runtimeStatusConfig);
  const hasActionConfigChanged = nextRuntimeStatusConfig.hasuraActionName !== runtimeStatusConfig.hasuraActionName
    || !hasSameStringList(nextRuntimeStatusConfig.hasuraActionCandidates, runtimeStatusConfig.hasuraActionCandidates);
  if (hasActionConfigChanged) {
    discoveredRuntimeStatusHasuraActionName = null;
    runtimeStatusActionDiscoveryAttemptMs = 0;
  }
  runtimeStatusConfig = nextRuntimeStatusConfig;
  persistRuntimeStatusConfig();
}

function setCloudBillingConfigFromProps(rawProps: unknown): void {
  const moduleProps = asRecord(rawProps);
  const properties = asRecord(moduleProps?.properties);
  const cloudBilling =
    firstRecordValue(moduleProps, [
      "cloudBilling",
      "cloud_billing",
      "billing",
      "billingConfig",
      "billingService",
      "cloudBillingService",
    ]) ??
    firstRecordValue(properties, [
      "cloudBilling",
      "cloud_billing",
      "billing",
      "billingConfig",
      "billingService",
      "cloudBillingService",
    ]) ??
    null;

  if (!cloudBilling) {
    persistCloudBillingConfig();
    return;
  }

  const nextConfig = parseCloudBillingConfigFromSource(cloudBilling, cloudBillingConfig);
  const hasQueryShapeChanged =
    nextConfig.baseUrl !== cloudBillingConfig.baseUrl ||
    nextConfig.summaryPath !== cloudBillingConfig.summaryPath ||
    nextConfig.graphqlEndpoint !== cloudBillingConfig.graphqlEndpoint ||
    nextConfig.hasuraActionName !== cloudBillingConfig.hasuraActionName ||
    !hasSameStringList(nextConfig.hasuraActionCandidates, cloudBillingConfig.hasuraActionCandidates) ||
    !hasSameStringList(nextConfig.services, cloudBillingConfig.services) ||
    nextConfig.currency !== cloudBillingConfig.currency ||
    nextConfig.lookbackDays !== cloudBillingConfig.lookbackDays;
  cloudBillingConfig = nextConfig;
  if (hasQueryShapeChanged) {
    cloudBillingLoaded = false;
    cloudBillingSummary = null;
    discoveredCloudBillingHasuraActionName = null;
    cloudBillingActionDiscoveryAttemptMs = 0;
  }
  persistCloudBillingConfig();
}

function setPlatformManagementConfigFromProps(rawProps: unknown): void {
  const moduleProps = asRecord(rawProps);
  const properties = asRecord(moduleProps?.properties);
  const platformDeploy =
    firstRecordValue(moduleProps, [
      "platformDeploy",
      "platform_deploy",
      "platformManagement",
      "platform_management",
      "organizationManagement",
      "organization_management",
    ]) ??
    firstRecordValue(properties, [
      "platformDeploy",
      "platform_deploy",
      "platformManagement",
      "platform_management",
      "organizationManagement",
      "organization_management",
    ]) ??
    null;

  if (!platformDeploy) {
    persistPlatformManagementConfig();
    return;
  }

  const nextConfig = parsePlatformManagementConfigFromSource(platformDeploy, platformManagementConfig);
  const hasGraphqlEndpointChanged = nextConfig.graphqlEndpoint !== platformManagementConfig.graphqlEndpoint;
  platformManagementConfig = nextConfig;
  if (hasGraphqlEndpointChanged) {
    platformManagementLoaded = false;
    platformManagementError = null;
  }
  persistPlatformManagementConfig();
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  init?: (element: HTMLElementTagNameMap[K]) => void,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (init) {
    init(element);
  }
  return element;
}

function escapeHtml(value: unknown): string {
  return asString(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function saveState(): void {
  writeStorage(JSON.stringify(state));
}

type InternalToastOptions = {
  subject?: string;
  dedupeKey?: string;
  persistent?: boolean;
};

function setToast(
  message: string,
  tone: "info" | "error" | "success" = "info",
  options: InternalToastOptions = {},
): void {
  const body = message.trim();
  if (!body) return;
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "toasts");
  const subject = options.subject
    ?? (tone === "success" ? "Completed" : tone === "error" ? "Action failed" : "Application status");
  void runtime.services.toasts.show({
    tone,
    subject,
    body,
    ...(options.dedupeKey ? { dedupeKey: options.dedupeKey } : {}),
    ...(options.persistent ? { persistent: true } : {}),
    ariaLive: tone === "error" ? "assertive" : "polite",
  }, { signal: runtime.signal }).then((result) => {
    if (result.ok) return;
    runtime.services.telemetry.error(result.error, {
      capability: "toasts",
      action: "show",
      tone,
    });
  });
}

function setView(view: ViewId, options: { syncNavigation?: boolean } = {}): void {
  if (state.activeView === view) {
    maybeLoadDataForActiveView(view);
    if (options.syncNavigation !== false) {
      syncContractNavigation(view);
    }
    return;
  }

  if (view !== "deployments") {
    stopPlatformManagementStatusPoll();
  }
  state.activeView = view;
  editingAuthAccountId = null;
  saveState();
  render();
  maybeLoadDataForActiveView(view);
  if (options.syncNavigation !== false) {
    syncContractNavigation(view);
  }
}

function maybeLoadDataForActiveView(view: ViewId): void {
  if (view === "preferences") {
    void loadPreferenceBrowserSubscriptions(
      preferenceBrowserSubscriptionsStatus !== "idle",
      preferenceBrowserSubscriptionsStatus !== "idle",
    );
    return;
  }

  if (view === "sync-lab") {
    void refreshContractSyncReceipts();
    return;
  }

  if (view === "mfe-management") {
    if (!mfeListLoaded && !mfeListLoading) {
      void loadMfeCatalog();
    }
    return;
  }

  if (view === "system-status") {
    if (!systemStatusSystemsLoaded) {
      void loadSystemStatusCatalog();
    } else {
      ensureSystemStatusSelectedFallback();
    }
    return;
  }

  if (view === "runtime-status") {
    void loadRuntimeStatusSummary();
    return;
  }

  if (view === "billing") {
    void loadCloudBillingSummary();
    return;
  }

  if (view === "organization" || view === "deployments" || view === "notifications") {
    const notificationOrganizationsLoaded = view !== "notifications" || getPlatformOrganizationOptions().length > 0;
    if (view === "notifications" && !platformNotificationTemplatesLoaded && platformNotificationTemplatesStatus !== "loading") {
      void loadPlatformNotificationTemplates();
    }
    if (!platformManagementLoading && (!platformManagementLoaded || !notificationOrganizationsLoaded)) {
      void loadPlatformManagement(platformManagementLoaded);
    } else if (view === "notifications") {
      ensurePlatformNotificationTargetAppFallback();
    } else if (view === "deployments") {
      ensurePlatformManagementStatusPoll();
    }
    return;
  }

  if (view === "templates") {
    if (!platformNotificationTemplatesLoaded && platformNotificationTemplatesStatus !== "loading") {
      void loadPlatformNotificationTemplates();
    }
    return;
  }

  if (view === "auth-gateways") {
    if (isAuthGatewayConfigured()) {
      if (!authGatewayAppsLoading) {
        void loadAuthGatewayApps();
      }
      return;
    }

    authGatewayApps = [];
    authGatewayAppsTotal = 0;
    editingAuthGatewayAppSlug = null;
    setToast("Auth gateway backend is not configured; skipping auth app load.", "info");
  }
}

function setActiveGateway(scope: GatewayKind): void {
  state.activeGateway = scope;
  editingAuthAccountId = null;
  saveState();
  render();
}

function getActiveAuthAccounts(): AuthGatewayAccount[] {
  return [...state.authGatewayAccounts[state.activeGateway]].sort((lhs, rhs) => {
    if (lhs.updatedAt === rhs.updatedAt) {
      return lhs.username.localeCompare(rhs.username);
    }
    return compareDateStringsByPreference(lhs.updatedAt, rhs.updatedAt);
  });
}

function getActiveFormAccount(): AuthGatewayAccount | null {
  if (!editingAuthAccountId) {
    return null;
  }

  return (
    state.authGatewayAccounts.internal.find((entry) => entry.id === editingAuthAccountId) ??
    state.authGatewayAccounts.external.find((entry) => entry.id === editingAuthAccountId) ??
    null
  );
}

function getEditingAuthGatewayApp(): RegistryAuthGatewayApp | null {
  if (!editingAuthGatewayAppSlug) {
    return null;
  }
  return findAuthGatewayApp(editingAuthGatewayAppSlug);
}

function getControl(form: HTMLFormElement, name: string): FormControl {
  const control = form.elements.namedItem(name);
  if (
    control instanceof HTMLInputElement ||
    control instanceof HTMLTextAreaElement ||
    control instanceof HTMLSelectElement
  ) {
    return control;
  }
  throw new Error(`Missing form control: ${name}`);
}

function getOptionalControl(form: HTMLFormElement, name: string): FormControl | HTMLInputElement | null {
  const control = form.elements.namedItem(name);
  if (
    control instanceof HTMLInputElement ||
    control instanceof HTMLTextAreaElement ||
    control instanceof HTMLSelectElement
  ) {
    return control;
  }
  return null;
}

function getFile(form: HTMLFormElement, name: string): File | null {
  const control = getOptionalControl(form, name);
  if (!(control instanceof HTMLInputElement)) {
    return null;
  }
  return control.files?.[0] ?? null;
}

function setConfigValue(name: keyof MfeRegistryConfig, value: string): void {
  if (name === "query") {
    mfeRegistryConfig = {
      ...mfeRegistryConfig,
      [name]: value,
      offset: 0,
    };
    return;
  }

  if (name === "selectedModuleKey") {
    const selectedModuleKey = value || null;
    mfeRegistryConfig = {
      ...mfeRegistryConfig,
      selectedModuleKey,
      versionOffset: selectedModuleKey === mfeRegistryConfig.selectedModuleKey ? mfeRegistryConfig.versionOffset : 0,
    };
    return;
  }

  if (name === "channel" && isRegistryChannel(value)) {
    mfeRegistryConfig = {
      ...mfeRegistryConfig,
      channel: value,
      offset: 0,
    };
    return;
  }

  if (name === "baseUrl") {
    mfeRegistryConfig = {
      ...mfeRegistryConfig,
      baseUrl: value,
      offset: 0,
      versionOffset: 0,
    };
    return;
  }
}

function persistRegistryFilters(): void {
  persistMfeRegistryConfig();
}

function appendQueryToPath(path: string, params: URLSearchParams | undefined): string {
  if (!params || [...params.keys()].length === 0) {
    return path;
  }
  const normalizedPath = path.trim();
  const query = params.toString();
  if (!query) {
    return normalizedPath;
  }
  const separator = normalizedPath.includes("?") ? "&" : "?";
  return `${normalizedPath}${separator}${query}`;
}

function resolveAuthGatewayTemplate(pathTemplate: string, values: Record<string, string>): string {
  let next = pathTemplate;
  for (const [name, value] of Object.entries(values)) {
    next = next.split(`{${name}}`).join(encodeURIComponent(value));
  }
  return next;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const value = payload.error;
    if (typeof value === "string" && value.trim()) {
      return value;
    }
    try {
      return JSON.stringify(value);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function createHttpError(status: number, message: string): Error & { status: number } {
  const error = new Error(message) as Error & { status: number };
  error.status = status;
  return error;
}

function parseJsonPayload(text: string): unknown | null {
  if (!text.trim()) {
    return {};
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function normalizeContractHttpMethod(method: string | undefined): HttpRequest["method"] | null {
  const normalized = (method || "GET").trim().toUpperCase();
  if (
    normalized === "GET"
    || normalized === "HEAD"
    || normalized === "POST"
    || normalized === "PUT"
    || normalized === "PATCH"
    || normalized === "DELETE"
  ) {
    return normalized;
  }
  return null;
}

function normalizeContractHttpBody(body: BodyInit | null | undefined): HttpBody | undefined | null {
  if (body === undefined || body === null) {
    return undefined;
  }
  if (
    typeof body === "string"
    || body instanceof ArrayBuffer
    || body instanceof Blob
    || body instanceof FormData
    || body instanceof URLSearchParams
  ) {
    return body;
  }
  return null;
}

async function requestContractJson<T>(
  target: string,
  path: string,
  init: RequestInit,
): Promise<T> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "http");

  const method = normalizeContractHttpMethod(init.method);
  const body = normalizeContractHttpBody(init.body);
  if (!method || body === null) {
    throw new Error(`The shell HTTP contract cannot represent the ${init.method || "GET"} request body.`);
  }

  const headers = Object.fromEntries(new Headers(init.headers).entries());
  delete headers.authorization;

  const result = await runtime.services.http.request<T>({
    target,
    path,
    method,
    headers,
    body,
    signal: init.signal ?? undefined,
    cacheMode: init.cache === "no-store" ? "bypass" : "default",
  });
  if (result.ok) {
    return result.value.data;
  }

  const details = asRecord(result.error.details);
  const rawStatus = details?.status;
  const status = typeof rawStatus === "number"
    ? rawStatus
    : Number.parseInt(asString(rawStatus), 10) || 0;
  throw createHttpError(
    status,
    extractErrorMessage(details?.response, result.error.message),
  );
}

async function requestMfeRegistryJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  return requestContractJson<T>("module-registry", path, init);
}

async function requestAuthGatewayJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  return requestContractJson<T>("auth-gateway", path, init);
}

function getCloudBillingActionNameCandidates(): string[] {
  const configuredName = normalizeGraphQLActionName(cloudBillingConfig.hasuraActionName, "");
  const configuredCandidates = dedupePreserveOrder(
    asStringList(cloudBillingConfig.hasuraActionCandidates)
      .map((candidate) => normalizeGraphQLActionName(candidate, candidate))
      .filter((candidate) => candidate.length > 0),
  );
  return dedupePreserveOrder([
    ...(discoveredCloudBillingHasuraActionName ? [discoveredCloudBillingHasuraActionName] : []),
    ...(configuredName ? [configuredName] : []),
    ...configuredCandidates,
    ...DEFAULT_CLOUD_BILLING_ACTION_CANDIDATES,
  ]);
}

function scoreCloudBillingActionCandidate(name: string): number {
  const normalized = name.toLowerCase();
  let score = 0;
  if (normalized.includes("billing")) {
    score += 100;
  }
  if (normalized.includes("hasurafetch")) {
    score += 80;
  }
  if (normalized.includes("summary")) {
    score += 50;
  }
  if (normalized.includes("cloud")) {
    score += 20;
  }
  return score;
}

function buildCloudBillingActionInput(actionName: string, input: Record<string, unknown>): Record<string, unknown> {
  const normalized = actionName.toLowerCase();
  if (normalized.includes("getbillingsummary")) {
    return { query: input };
  }
  return { body: { input } };
}

async function requestCloudBillingGraphql<TData>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<GraphQLEnvelope<TData>> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "graphql");
  const result = await runtime.services.graphql.execute<JsonValue, JsonObject>({
    target: "platform-graphql",
    document: query,
    variables: variables as JsonObject,
    timeoutMs: cloudBillingConfig.requestTimeoutMs,
    cacheMode: "bypass",
  });
  if (result.ok) {
    if (!contractCloudBillingGraphqlActiveReported) {
      contractCloudBillingGraphqlActiveReported = true;
      runtime.services.telemetry.event("mfe.internal.operations.contract_cloud_billing_graphql_active", {
        target: "platform-graphql",
        credentialOwner: "shell",
      });
    }
    return result.value as unknown as GraphQLEnvelope<TData>;
  }
  const details = asRecord(result.error.details);
  const rawStatus = details?.status;
  const status = typeof rawStatus === "number"
    ? rawStatus
    : Number.parseInt(asString(rawStatus), 10) || 0;
  throw createHttpError(status, extractErrorMessage(details?.response, result.error.message));
}

async function discoverCloudBillingActionName(): Promise<string | null> {
  if (discoveredCloudBillingHasuraActionName) {
    return discoveredCloudBillingHasuraActionName;
  }

  const now = Date.now();
  if (now - cloudBillingActionDiscoveryAttemptMs < VM_STATS_ACTION_DISCOVERY_COOLDOWN_MS) {
    return null;
  }
  cloudBillingActionDiscoveryAttemptMs = now;

  let introspectionPayload: GraphQLEnvelope<GraphQLIntrospectionPayload["data"]>;
  try {
    introspectionPayload = await requestCloudBillingGraphql<GraphQLIntrospectionPayload["data"]>(
      "query DiscoverMutationFields { __schema { mutationType { fields { name } } } }",
    );
  } catch {
    return null;
  }

  const fields = (
    introspectionPayload.data?.__schema?.mutationType?.fields ?? []
  ).map((field) => (field?.name ?? "").trim())
    .filter((name) => name.length > 0)
    .filter((name) => VM_STATS_GRAPHQL_IDENTIFIER_PATTERN.test(name));
  const best = fields
    .map((name) => ({ name, score: scoreCloudBillingActionCandidate(name) }))
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))
    .find((entry) => entry.score > 0);

  discoveredCloudBillingHasuraActionName = best?.name ?? null;
  return discoveredCloudBillingHasuraActionName;
}

async function requestCloudBillingAction<TData>(input: Record<string, unknown>): Promise<TData> {
  const actionCandidates = getCloudBillingActionNameCandidates();
  let lastErrorMessage = "Cloud billing Hasura action request failed.";
  let missingFieldErrorSeen = false;

  for (const actionName of actionCandidates) {
    try {
      const responsePayload = await requestCloudBillingGraphql<Record<string, unknown>>(
        `mutation CloudBillingAction($input: json!) { ${CLOUD_BILLING_GRAPHQL_MUTATION_FIELD}: ${actionName}(input: $input) }`,
        { input: buildCloudBillingActionInput(actionName, input) },
      );

      if (Array.isArray(responsePayload.errors) && responsePayload.errors.length > 0) {
        const message = responsePayload.errors
          .map((entry) => asString(entry?.message))
          .find(Boolean) || "GraphQL action returned an unknown error.";
        lastErrorMessage = message;
        if (isVmStatsActionMissingFieldError(message, actionName) || isVmStatsActionMissingFieldError(message, CLOUD_BILLING_GRAPHQL_MUTATION_FIELD)) {
          missingFieldErrorSeen = true;
          continue;
        }
        throw new Error(message);
      }

      const actionResult = responsePayload.data?.[CLOUD_BILLING_GRAPHQL_MUTATION_FIELD];
      if (!actionResult) {
        lastErrorMessage = `GraphQL response for ${actionName} did not return ${CLOUD_BILLING_GRAPHQL_MUTATION_FIELD}.`;
        missingFieldErrorSeen = true;
        continue;
      }

      discoveredCloudBillingHasuraActionName = actionName;
      return actionResult as TData;
    } catch (error) {
      if (error instanceof Error) {
        lastErrorMessage = error.message;
      }
      if (isVmStatsActionMissingFieldError(lastErrorMessage, actionName)) {
        missingFieldErrorSeen = true;
        continue;
      }
      break;
    }
  }

  if (missingFieldErrorSeen) {
    const discoveredName = await discoverCloudBillingActionName();
    if (discoveredName && !actionCandidates.includes(discoveredName)) {
      return requestCloudBillingAction<TData>(input);
    }
  }

  throw new Error(lastErrorMessage);
}

const PLATFORM_MANAGEMENT_GRAPHQL_COLLECTIONS = [
  "platform_organizations",
  "platform_apps",
  "platform_app_operations",
  "platform_app_operation_steps",
  "platform_notification_browser_subscriptions",
  "platform_notification_templates",
  "platform_notification_template_assets",
];
const PLATFORM_MANAGEMENT_STATUS_POLL_MS = 15_000;
const PLATFORM_MANAGEMENT_ACTION_RETRY_DELAYS_MS = [750, 1_500, 3_000];

type PlatformDirectusListResponse = {
  data?: unknown[];
};

type PlatformDirectusItemResponse = {
  data?: unknown;
};

const PLATFORM_ORGANIZATION_DIRECTUS_FIELDS = [
  "id",
  "organization_key",
  "name",
  "status",
  "description",
  "default_domain",
  "default_keycloak_realm",
  "default_cloud_provider",
  "settings_json",
  "date_created",
  "date_updated",
].join(",");

const PLATFORM_APP_DIRECTUS_FIELDS = [
  "id",
  "organization_id.id",
  "organization_id.organization_key",
  "organization_id.name",
  "app_key",
  "display_name",
  "status",
  "site_key",
  "keycloak_realm",
  "cloud_provider",
  "deployment_strategy",
  "deployment_status",
  "domain",
  "production_hostname",
  "preview_hostname",
  "production_url",
  "preview_url",
  "cache_refresh_enabled",
  "production_cache_refresh_url",
  "preview_cache_refresh_url",
  "app_auth_slug_production",
  "app_auth_slug_preview",
  "terraform_workspace_production",
  "terraform_workspace_preview",
  "terraform_project",
  "template_source_repo",
  "template_ref",
  "template_commit_sha",
  "last_deployed_at",
  "deployed_source_version",
  "last_error",
  "config_json",
  "date_created",
  "date_updated",
].join(",");

const PLATFORM_OPERATION_DIRECTUS_FIELDS = [
  "id",
  "app_id.id",
  "app_id.app_key",
  "app_id.display_name",
  "app_id.keycloak_realm",
  "operation_type",
  "status",
  "execution_provider",
  "requested_at",
  "started_at",
  "finished_at",
  "terraform_workspace",
  "terraform_run_id",
  "terraform_run_url",
  "result_json",
  "error_message",
  "date_created",
  "date_updated",
].join(",");

const PLATFORM_OPERATION_STEP_DIRECTUS_FIELDS = [
  "id",
  "operation_id.id",
  "app_id.id",
  "step_key",
  "step_label",
  "status",
  "sequence",
  "message",
  "result_json",
  "error_message",
  "started_at",
  "finished_at",
  "duration_ms",
  "date_created",
  "date_updated",
].join(",");

const PLATFORM_NOTIFICATION_BROWSER_SUBSCRIPTION_DIRECTUS_FIELDS = [
  "id",
  "source",
  "browser_installation_id",
  "endpoint_hash",
  "expiration_time",
  "user_id",
  "user_email",
  "is_preferred",
  "organization_id",
  "app_id",
  "permission",
  "capabilities_json",
  "fallback_channels_json",
  "user_agent",
  "metadata_json",
  "status",
  "last_seen_at",
  "date_created",
  "date_updated",
].join(",");

const PLATFORM_NOTIFICATION_TEMPLATE_DIRECTUS_FIELDS = [
  "id",
  "notification_key",
  "name",
  "description",
  "status",
  "locale",
  "channels_json",
  "required_parameters_json",
  "sample_parameters_json",
  "subject_template",
  "title_template",
  "body_template",
  "text_template",
  "html_template",
  "data_template_json",
  "options_template_json",
  "assets_json",
  "stylesheets_json",
  "metadata_json",
  "date_created",
  "date_updated",
].join(",");

async function requestContractPlatformGraphql<TData>(
  query: string,
  variables: Record<string, unknown>,
): Promise<GraphQLEnvelope<TData>> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "graphql");

  const request = {
    target: "platform-graphql",
    document: query,
    operationName: "PlatformManagementAction",
    variables: variables as JsonObject,
    timeoutMs: platformManagementConfig.requestTimeoutMs,
    cacheMode: "bypass",
    transport: "websocket",
  } as Parameters<typeof runtime.services.graphql.execute<JsonValue, JsonObject>>[0] & {
    transport: "websocket";
  };
  const result = await runtime.services.graphql.execute<JsonValue, JsonObject>(request);
  if (result.ok) {
    if (!contractPlatformGraphqlActiveReported) {
      contractPlatformGraphqlActiveReported = true;
      runtime.services.telemetry.event("mfe.internal.operations.contract_graphql_active", {
        target: "platform-graphql",
        credentialOwner: "shell",
        transport: "websocket",
      });
    }
    return result.value as unknown as GraphQLEnvelope<TData>;
  }

  const details = asRecord(result.error.details);
  const rawStatus = details?.status;
  const status = typeof rawStatus === "number"
    ? rawStatus
    : Number.parseInt(asString(rawStatus), 10) || 0;
  throw createHttpError(
    status,
    extractErrorMessage(details?.response, result.error.message),
  );
}

function unwrapPlatformGraphqlData<TData>(envelope: GraphQLEnvelope<TData>): TData {
  if (Array.isArray(envelope.errors) && envelope.errors.length > 0) {
    const messages = envelope.errors
      .map((entry) => asString(entry?.message))
      .filter(Boolean);
    throw new Error(messages.join("; ") || "Hasura GraphQL returned an error.");
  }
  if (!envelope.data) {
    throw new Error("Hasura GraphQL response did not include data.");
  }
  return envelope.data;
}

async function requestPlatformGraphql<TData>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<TData> {
  const envelope = await requestContractPlatformGraphql<TData>(query, variables);
  return unwrapPlatformGraphqlData(envelope);
}

function isPlatformManagementReadAction(actionName: string): boolean {
  const normalized = normalizeGraphQLActionName(actionName, "").toLowerCase();
  return normalized.startsWith("gravitee_directus_api_read");
}

function isRetryablePlatformManagementError(error: unknown): boolean {
  const status = getHttpStatusFromError(error);
  if (status !== null) {
    return status === 408 || status === 425 || status === 429 || status >= 500;
  }

  const message = error instanceof Error ? error.message : String(error);
  return /internal error|upstream http (?:5\d\d|429|408)|service in fail-fast|timed?\s*out|timeout|temporar|network|failed to fetch|load failed|econnreset|socket/i.test(message);
}

function waitForPlatformManagementRetry(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });
}

async function requestPlatformAction<TData>(
  actionName: string,
  input: Record<string, unknown> = {},
): Promise<TData> {
  const retryDelays = isPlatformManagementReadAction(actionName) ? PLATFORM_MANAGEMENT_ACTION_RETRY_DELAYS_MS : [];
  let lastError: unknown = null;
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      const data = await requestPlatformGraphql<Record<string, unknown>>(
        `
        mutation PlatformManagementAction($input: json!) {
          ${PLATFORM_MANAGEMENT_GRAPHQL_MUTATION_FIELD}: ${actionName}(input: $input)
        }
        `,
        { input },
      );
      const payload = data[PLATFORM_MANAGEMENT_GRAPHQL_MUTATION_FIELD];
      if (payload === undefined || payload === null) {
        throw new Error(`Hasura action ${actionName} returned an empty response.`);
      }
      return payload as TData;
    } catch (error) {
      lastError = error;
      const delayMs = retryDelays[attempt];
      if (delayMs === undefined || !isRetryablePlatformManagementError(error)) {
        throw error;
      }
      await waitForPlatformManagementRetry(delayMs);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Hasura action ${actionName} failed.`);
}

function normalizePlatformDeploySecretsPayload(payload: unknown): PlatformDeploySecretsInput {
  const record = asRecord(payload) ?? {};
  const source = asRecord(record.body) ?? record;
  const authMode = asString(source.github_auth_mode) === "github_app" ? "github_app" : "token";
  return {
    tfe_token: asString(source.tfe_token),
    tfe_agent_pool_id: asString(source.tfe_agent_pool_id),
    tfe_organization: asString(source.tfe_organization),
    cloudflare_token: asString(source.cloudflare_token),
    cloudflare_account_id: asString(source.cloudflare_account_id),
    cloudflare_zone_id: asString(source.cloudflare_zone_id),
    github_auth_mode: authMode,
    github_token: asString(source.github_token),
    github_app_id: asString(source.github_app_id),
    github_app_installation_id: asString(source.github_app_installation_id),
    github_app_private_key: "",
  };
}

function platformDirectusArray(payload: unknown): unknown[] {
  let current = payload;
  for (let depth = 0; depth < 6; depth += 1) {
    if (typeof current === "string") {
      const parsed = parseJsonPayload(current);
      if (parsed === null) {
        return [];
      }
      current = parsed;
      continue;
    }
    if (Array.isArray(current)) {
      return current;
    }
    const record = asRecord(current);
    if (!record) {
      return [];
    }
    for (const key of ["data", "items", "records", "rows", "browser_subscriptions", "browserSubscriptions"]) {
      const value = record[key];
      if (Array.isArray(value)) {
        return value;
      }
    }
    const next = record.body ?? record.response ?? record.result ?? record.payload ??
      (asRecord(record.data) ? record.data : undefined) ??
      (asRecord(record.items) ? record.items : undefined);
    if (next === undefined || next === null || next === current) {
      return [];
    }
    current = next;
  }
  return [];
}

function platformDirectusItem(payload: unknown): unknown {
  let current = payload;
  for (let depth = 0; depth < 6; depth += 1) {
    if (typeof current === "string") {
      const parsed = parseJsonPayload(current);
      if (parsed === null) {
        return current;
      }
      current = parsed;
      continue;
    }
    const record = asRecord(current);
    if (!record) {
      return current;
    }
    const value = record.data ?? record.item;
    if (value !== undefined && value !== null) {
      current = value;
      continue;
    }
    const next = record.body ?? record.response ?? record.result ?? record.payload;
    if (next === undefined || next === null || next === current) {
      return current;
    }
    current = next;
  }
  return current;
}

function formatPlatformManagementError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : fallback;
  const missingRootField = message.match(/field '([^']+)' not found in type:\s*'[^']*root'/i)?.[1] ?? "";
  if (missingRootField && PLATFORM_MANAGEMENT_GRAPHQL_COLLECTIONS.some((collection) => missingRootField.includes(collection))) {
    return `The platform management view must use Hasura actions for Directus platform registry access; '${missingRootField}' is not a Hasura root field.`;
  }
  return message || fallback;
}

function normalizePlatformOrganization(raw: unknown): PlatformOrganization {
  const source = asRecord(raw) ?? {};
  return {
    id: asString(source.id),
    organization_key: asString(source.organization_key),
    name: asString(source.name, asString(source.organization_key, "Organization")),
    status: asString(source.status, "active"),
    description: asString(source.description),
    default_domain: asString(source.default_domain, platformManagementConfig.defaultDomain),
    default_keycloak_realm: normalizePlatformRealm(source.default_keycloak_realm),
    default_cloud_provider: asString(source.default_cloud_provider, platformManagementConfig.defaultCloudProvider),
    settings_json: normalizeJsonObject(source.settings_json),
    date_created: asString(source.date_created, nowStamp()),
    date_updated: asString(source.date_updated) || null,
  };
}

function normalizePlatformApp(raw: unknown): PlatformApp {
  const source = asRecord(raw) ?? {};
  const organization = asRecord(source.organization_id) ?? asRecord(source.organization);
  const organizationId = organization
    ? asString(organization.id, asString(organization.organization_id))
    : asString(source.organization_id, asString(source.organizationId));
  const appKey = asString(source.app_key);
  const realm = normalizePlatformRealm(source.keycloak_realm);
  const domain = asString(source.domain, platformManagementConfig.defaultDomain);
  const productionHostname = asString(source.production_hostname, formatPlatformHostname(appKey, domain, platformManagementConfig.productionHostnamePattern));
  const previewHostname = asString(source.preview_hostname, formatPlatformHostname(appKey, domain, platformManagementConfig.previewHostnamePattern));
  const productionUrl = asString(source.production_url, productionHostname ? `https://${productionHostname}` : "");
  const previewUrl = asString(source.preview_url, previewHostname ? `https://${previewHostname}` : "");
  return {
    id: asString(source.id),
    organization_id: organizationId || null,
    organization_label: organization
      ? asString(organization.name, asString(organization.organization_key))
      : "",
    app_key: appKey,
    display_name: asString(source.display_name, appKey),
    status: normalizePlatformAppStatus(source.status),
    site_key: asString(source.site_key, appKey),
    keycloak_realm: realm,
    cloud_provider: asString(source.cloud_provider, platformManagementConfig.defaultCloudProvider),
    deployment_strategy: normalizePlatformDeploymentStrategy(
      source.deployment_strategy,
      platformManagementConfig.defaultDeploymentStrategy,
    ),
    deployment_status: normalizePlatformDeploymentStatus(source.deployment_status),
    domain,
    production_hostname: productionHostname,
    preview_hostname: previewHostname,
    production_url: productionUrl,
    preview_url: previewUrl,
    cache_refresh_enabled: asBooleanValue(source.cache_refresh_enabled) ?? true,
    production_cache_refresh_url: asString(source.production_cache_refresh_url, buildPlatformCacheRefreshUrl(productionUrl)),
    preview_cache_refresh_url: asString(source.preview_cache_refresh_url, buildPlatformCacheRefreshUrl(previewUrl)),
    app_auth_slug_production: asString(source.app_auth_slug_production, appKey),
    app_auth_slug_preview: asString(source.app_auth_slug_preview, `${appKey}-preview`),
    terraform_workspace_production: asString(source.terraform_workspace_production, appKey),
    terraform_workspace_preview: asString(source.terraform_workspace_preview, `${appKey}-preview`),
    terraform_project: asString(source.terraform_project),
    template_source_repo: asString(source.template_source_repo, platformManagementConfig.defaultTemplateSourceRepo),
    template_ref: asString(source.template_ref, platformManagementConfig.defaultTemplateRef),
    template_commit_sha: asString(source.template_commit_sha),
    last_deployed_at: asString(source.last_deployed_at) || null,
    deployed_app_version: firstNonEmptyValue([
      source.deployed_source_version,
      source.deployedSourceVersion,
      source.source_version,
      source.sourceVersion,
      getPlatformDeploymentSourceVersionFromRecord(source),
      getPlatformDeploymentSourceVersionFromRecord(normalizeJsonObject(source.config_json)),
    ]) || null,
    last_error: asString(source.last_error),
    config_json: normalizeJsonObject(source.config_json),
    date_created: asString(source.date_created, nowStamp()),
    date_updated: asString(source.date_updated) || null,
  };
}

function normalizePlatformOperation(raw: unknown): PlatformAppOperation {
  const source = asRecord(raw) ?? {};
  const app = asRecord(source.app_id);
  const appId = app ? asString(app.id) : asString(source.app_id);
  const appKey = app ? asString(app.app_key) : "";
  const realm = app ? asString(app.keycloak_realm) : "";
  return {
    id: asString(source.id),
    app_id: appId,
    app_label: app ? `${realm}/${appKey}` : appId,
    operation_type: normalizePlatformOperationType(source.operation_type),
    status: normalizePlatformOperationStatus(source.status),
    execution_provider: normalizePlatformDeploymentStrategy(
      source.execution_provider,
      platformManagementConfig.defaultDeploymentStrategy,
    ),
    requested_at: asString(source.requested_at, asString(source.date_created, nowStamp())),
    started_at: asString(source.started_at) || null,
    finished_at: asString(source.finished_at) || null,
    terraform_workspace: asString(source.terraform_workspace),
    terraform_run_id: asString(source.terraform_run_id),
    terraform_run_url: asString(source.terraform_run_url),
    input_json: normalizeJsonObject(source.input_json),
    result_json: normalizeJsonObject(source.result_json),
    error_message: asString(source.error_message),
    log_excerpt: asString(source.log_excerpt),
    date_created: asString(source.date_created, nowStamp()),
    date_updated: asString(source.date_updated) || null,
  };
}

function normalizePlatformOperationStep(raw: unknown): PlatformAppOperationStep {
  const source = asRecord(raw) ?? {};
  const operation = asRecord(source.operation_id);
  const app = asRecord(source.app_id);
  return {
    id: asString(source.id),
    operation_id: operation ? asString(operation.id) : asString(source.operation_id),
    app_id: app ? asString(app.id) : asString(source.app_id),
    step_key: asString(source.step_key),
    step_label: asString(source.step_label, asString(source.step_key, "Step")),
    status: normalizePlatformOperationStatus(source.status),
    sequence: asNumberValue(source.sequence, 0),
    message: asString(source.message),
    result_json: normalizeJsonObject(source.result_json),
    error_message: asString(source.error_message),
    log_excerpt: asString(source.log_excerpt),
    started_at: asString(source.started_at) || null,
    finished_at: asString(source.finished_at) || null,
    duration_ms: asNumberValue(source.duration_ms, 0) || null,
    date_created: asString(source.date_created, nowStamp()),
    date_updated: asString(source.date_updated) || null,
  };
}

function normalizePlatformNotificationTemplateStatus(value: unknown): PlatformNotificationTemplateStatus {
  const normalized = asString(value, "draft").toLowerCase();
  if (normalized === "published" || normalized === "active" || normalized === "archived") {
    return normalized;
  }
  return "draft";
}

function normalizeTemplateJsonValue(value: unknown, fallback: unknown[] | Record<string, unknown>): unknown[] | Record<string, unknown> {
  let current = value;
  if (typeof current === "string") {
    const parsed = parseJsonPayload(current);
    current = parsed === null ? fallback : parsed;
  }
  if (Array.isArray(current)) {
    return current;
  }
  const record = asRecord(current);
  return record ?? fallback;
}

function normalizeTemplateJsonObject(value: unknown): Record<string, unknown> {
  return asRecord(normalizeTemplateJsonValue(value, {})) ?? {};
}

function normalizeTemplateJsonArrayOrObject(value: unknown, fallback: unknown[] | Record<string, unknown> = []): unknown[] | Record<string, unknown> {
  return normalizeTemplateJsonValue(value, fallback);
}

function normalizeTemplateStringArray(value: unknown): string[] {
  const normalized = normalizeTemplateJsonValue(value, []);
  return dedupePreserveOrder(asStringList(normalized));
}

function normalizePlatformNotificationTemplateRecord(raw: unknown): PlatformNotificationTemplateRecord {
  const source = asRecord(raw) ?? {};
  const notificationKey = asString(source.notification_key);
  return {
    id: asString(source.id),
    notification_key: notificationKey,
    name: asString(source.name, notificationKey || "Notification template"),
    description: asString(source.description),
    status: normalizePlatformNotificationTemplateStatus(source.status),
    locale: asString(source.locale, "en"),
    channels_json: normalizeTemplateStringArray(source.channels_json),
    required_parameters_json: normalizeTemplateJsonArrayOrObject(source.required_parameters_json, []),
    sample_parameters_json: normalizeTemplateJsonObject(source.sample_parameters_json),
    subject_template: asString(source.subject_template),
    title_template: asString(source.title_template),
    body_template: asString(source.body_template),
    text_template: asString(source.text_template),
    html_template: asString(source.html_template),
    data_template_json: normalizeTemplateJsonObject(source.data_template_json),
    options_template_json: normalizeTemplateJsonObject(source.options_template_json),
    assets_json: normalizeTemplateJsonArrayOrObject(source.assets_json, []),
    stylesheets_json: normalizeTemplateJsonArrayOrObject(source.stylesheets_json, []),
    metadata_json: normalizeTemplateJsonObject(source.metadata_json),
    date_created: asString(source.date_created, nowStamp()),
    date_updated: asString(source.date_updated) || null,
  };
}

function getDefaultPlatformNotificationTemplateDraft(): PlatformNotificationTemplateRecord {
  return {
    id: "",
    notification_key: "platform.deploy.operation-step",
    name: "Platform deployment step",
    description: "",
    status: "draft",
    locale: "en",
    channels_json: ["browser_push", "email", "sms"],
    required_parameters_json: ["operation_id", "operation_type", "step_label", "status", "message"],
    sample_parameters_json: {
      operation_id: "sample-operation-id",
      operation_type: "redeploy",
      step_key: "deploy",
      step_label: "Deploy application",
      status: "succeeded",
      message: "Deploy application completed.",
    },
    subject_template: "Platform {{operation_type}}: {{step_label}} {{status}}",
    title_template: "Platform {{operation_type}}: {{step_label}} {{status}}",
    body_template: "{{message}}",
    text_template: "{{message}}",
    html_template: "",
    data_template_json: {
      operation_id: "{{operation_id}}",
      operation_type: "{{operation_type}}",
      app_id: "{{app_id}}",
      step_key: "{{step_key}}",
      status: "{{status}}",
    },
    options_template_json: {
      tag: "platform-deploy-{{operation_id}}-{{step_key}}-{{status}}",
      ttl_seconds: 3600,
      urgency: "normal",
      renotify: true,
    },
    assets_json: [],
    stylesheets_json: [],
    metadata_json: {},
    date_created: nowStamp(),
    date_updated: null,
  };
}

function isPlatformDeploymentBusy(status: PlatformDeploymentStatus): boolean {
  return status === "queued" || status === "deploying" || status === "destroying";
}

function isPlatformOperationBusy(status: PlatformOperationStatus): boolean {
  return status === "queued" || status === "running";
}

function getPlatformOperationEffectiveStatus(operation: PlatformAppOperation): PlatformOperationStatus {
  if (!isPlatformOperationBusy(operation.status)) {
    return operation.status;
  }

  const finishStep = getPlatformOperationSteps(operation.id).find((step) => step.step_key === "finish");
  if (finishStep && !isPlatformOperationBusy(finishStep.status)) {
    return finishStep.status;
  }

  if (operation.finished_at) {
    return operation.error_message || operation.log_excerpt ? "failed" : "succeeded";
  }

  return operation.status;
}

function isPlatformOperationActive(operation: PlatformAppOperation): boolean {
  return isPlatformOperationBusy(getPlatformOperationEffectiveStatus(operation));
}

function getActivePlatformOperationForApp(appId: string): PlatformAppOperation | null {
  return getPlatformOperationsForApp(appId).find(isPlatformOperationActive) ?? null;
}

function isPlatformAppLockedForDeployment(app: PlatformApp): boolean {
  return isPlatformDeploymentBusy(app.deployment_status)
    || Boolean(getActivePlatformOperationForApp(app.id))
    || Boolean(platformOperationInFlightKey?.endsWith(`:${app.id}`));
}

function getPlatformAppDeploymentLockLabel(app: PlatformApp): string {
  if (!isPlatformAppLockedForDeployment(app)) {
    return "";
  }
  if (app.deployment_status === "destroying") {
    return "Destroying";
  }
  if (app.deployment_status === "queued") {
    return "Queued";
  }
  return "Deploying";
}

function hasActivePlatformManagementWork(): boolean {
  return platformApps.some((app) => isPlatformDeploymentBusy(app.deployment_status))
    || platformAppOperations.some(isPlatformOperationActive)
    || platformOperationInFlightKey !== null;
}

function stopPlatformManagementStatusPoll(): void {
  if (platformManagementStatusPollHandle !== null) {
    window.clearTimeout(platformManagementStatusPollHandle);
    platformManagementStatusPollHandle = null;
  }
}

function ensurePlatformManagementStatusPoll(): void {
  if (
    platformManagementStatusPollHandle !== null
    || state.activeView !== "deployments"
    || !platformManagementLoaded
    || !hasActivePlatformManagementWork()
  ) {
    return;
  }

  platformManagementStatusPollHandle = window.setTimeout(() => {
    platformManagementStatusPollHandle = null;
    void refreshPlatformManagementStatus();
  }, PLATFORM_MANAGEMENT_STATUS_POLL_MS);
}

async function loadPlatformOperationSteps(fallback: PlatformAppOperationStep[] = []): Promise<PlatformAppOperationStep[]> {
  try {
    const payload = await requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readOperationSteps, {
      query: {
        fields: PLATFORM_OPERATION_STEP_DIRECTUS_FIELDS,
        sort: "operation_id,sequence,date_created",
        limit: PLATFORM_OPERATION_LIST_LIMIT * 10,
      },
    });
    return platformDirectusArray(payload).map(normalizePlatformOperationStep);
  } catch (error) {
    console.warn("Unable to load platform operation steps.", error);
    return fallback;
  }
}

async function refreshPlatformManagementStatus(): Promise<void> {
  if (
    state.activeView !== "deployments"
    || platformManagementRefreshing
    || platformManagementLoading
    || !platformManagementLoaded
  ) {
    return;
  }

  platformManagementRefreshing = true;
  try {
    const appsPayload = await requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readApps, {
      query: {
        fields: PLATFORM_APP_DIRECTUS_FIELDS,
        sort: "keycloak_realm,app_key",
        limit: PLATFORM_APP_LIST_LIMIT,
      },
    });
    const operationsPayload = await requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readOperations, {
      query: {
        fields: PLATFORM_OPERATION_DIRECTUS_FIELDS,
        sort: "-date_created",
        limit: PLATFORM_OPERATION_LIST_LIMIT,
      },
    });
    const operationSteps = await loadPlatformOperationSteps(platformAppOperationSteps);
    platformApps = platformDirectusArray(appsPayload).map(normalizePlatformApp);
    platformAppOperations = platformDirectusArray(operationsPayload).map(normalizePlatformOperation);
    platformAppOperationSteps = operationSteps;
    await removeCompletedDeletedPlatformApps();
    platformManagementError = null;

    if (editingPlatformAppId && !platformApps.some((app) => app.id === editingPlatformAppId)) {
      editingPlatformAppId = null;
    }
    if (selectedPlatformAppDetailId && !platformApps.some((app) => app.id === selectedPlatformAppDetailId)) {
      selectedPlatformAppDetailId = null;
    }
    if (platformNotificationTargetAppId && !platformApps.some((app) => app.id === platformNotificationTargetAppId)) {
      platformNotificationTargetAppId = null;
      platformNotificationTargetOrganizationId = null;
      resetPlatformNotificationTestState();
      clearPlatformNotificationSubscriptionBrowserState("Load subscription stats or browse records for the selected app.");
    }
  } catch (error) {
    platformManagementError = formatPlatformManagementError(error, "Failed to refresh platform deployment status.");
  } finally {
    platformManagementRefreshing = false;
    render();
    ensurePlatformManagementStatusPoll();
  }
}

async function loadPlatformManagement(force = false): Promise<void> {
  if (platformManagementLoading) {
    return;
  }
  if (platformManagementLoaded && !force) {
    return;
  }

  const hadLoadedData = platformManagementLoaded;
  platformManagementLoading = true;
  platformManagementError = null;
  if (!hadLoadedData) {
    platformApps = [];
    platformAppOperations = [];
    platformAppOperationSteps = [];
  }
  if (force) {
    editingPlatformAppId = null;
  }
  setToast("Loading organization apps through the live WebSocket...", "info");
  render();

  try {
    const organizationsPayload = await requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readOrganizations, {
      query: {
        fields: PLATFORM_ORGANIZATION_DIRECTUS_FIELDS,
        sort: "organization_key",
        limit: 100,
      },
    });
    const appsPayload = await requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readApps, {
      query: {
        fields: PLATFORM_APP_DIRECTUS_FIELDS,
        sort: "keycloak_realm,app_key",
        limit: PLATFORM_APP_LIST_LIMIT,
      },
    });
    const operationsPayload = await requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readOperations, {
      query: {
        fields: PLATFORM_OPERATION_DIRECTUS_FIELDS,
        sort: "-date_created",
        limit: PLATFORM_OPERATION_LIST_LIMIT,
      },
    });
    const operationSteps = await loadPlatformOperationSteps(platformAppOperationSteps);
    platformOrganizations = platformDirectusArray(organizationsPayload).map(normalizePlatformOrganization);
    platformApps = platformDirectusArray(appsPayload).map(normalizePlatformApp);
    platformAppOperations = platformDirectusArray(operationsPayload).map(normalizePlatformOperation);
    platformAppOperationSteps = operationSteps;
    await removeCompletedDeletedPlatformApps();
    platformManagementLoaded = true;

    if (editingPlatformOrganizationId && !platformOrganizations.some((org) => org.id === editingPlatformOrganizationId)) {
      editingPlatformOrganizationId = null;
    }
    if (!editingPlatformOrganizationId && !creatingPlatformOrganization) {
      editingPlatformOrganizationId = getPlatformOrganizationOptions()[0]?.id ?? null;
    }
    if (editingPlatformAppId && !platformApps.some((app) => app.id === editingPlatformAppId)) {
      editingPlatformAppId = null;
    }
    if (selectedPlatformAppDetailId && !platformApps.some((app) => app.id === selectedPlatformAppDetailId)) {
      selectedPlatformAppDetailId = null;
    }
    if (platformNotificationTargetAppId && !platformApps.some((app) => app.id === platformNotificationTargetAppId)) {
      platformNotificationTargetAppId = null;
      platformNotificationTargetOrganizationId = null;
      resetPlatformNotificationTestState();
      clearPlatformNotificationSubscriptionBrowserState("Load subscription stats or browse records for the selected app.");
    }

    setToast(`Loaded ${platformApps.length} app(s).`, "success");
  } catch (error) {
    platformManagementError = formatPlatformManagementError(error, "Failed to load platform apps.");
    if (!hadLoadedData) {
      platformApps = [];
      platformAppOperations = [];
      platformAppOperationSteps = [];
    }
    editingPlatformAppId = null;
    platformManagementLoaded = false;
    setToast(platformManagementError, "error");
  } finally {
    platformManagementLoading = false;
    render();
    ensurePlatformManagementStatusPoll();
  }
}

function sortPlatformNotificationTemplates(templates: PlatformNotificationTemplateRecord[]): PlatformNotificationTemplateRecord[] {
  return [...templates].sort((left, right) => {
    const keyCompare = left.notification_key.localeCompare(right.notification_key);
    if (keyCompare !== 0) {
      return keyCompare;
    }
    const localeCompare = left.locale.localeCompare(right.locale);
    if (localeCompare !== 0) {
      return localeCompare;
    }
    return left.status.localeCompare(right.status);
  });
}

function ensurePlatformNotificationTemplateSelection(): void {
  if (platformNotificationTemplateFormMode === "new") {
    return;
  }
  if (selectedPlatformNotificationTemplateId && platformNotificationTemplates.some((template) => template.id === selectedPlatformNotificationTemplateId)) {
    return;
  }
  selectedPlatformNotificationTemplateId = platformNotificationTemplates[0]?.id ?? null;
  if (!selectedPlatformNotificationTemplateId) {
    platformNotificationTemplateFormMode = "new";
  }
}

function getSelectedPlatformNotificationTemplate(): PlatformNotificationTemplateRecord | null {
  if (platformNotificationTemplateFormMode === "new") {
    return null;
  }
  ensurePlatformNotificationTemplateSelection();
  return platformNotificationTemplates.find((template) => template.id === selectedPlatformNotificationTemplateId) ?? null;
}

function getEditingPlatformNotificationTemplate(): PlatformNotificationTemplateRecord {
  return getSelectedPlatformNotificationTemplate() ?? getDefaultPlatformNotificationTemplateDraft();
}

async function loadPlatformNotificationTemplates(force = false): Promise<void> {
  if (platformNotificationTemplatesStatus === "loading" || (platformNotificationTemplatesStatus === "saving" && !force)) {
    return;
  }
  if (platformNotificationTemplatesLoaded && !force) {
    ensurePlatformNotificationTemplateSelection();
    return;
  }

  platformNotificationTemplatesStatus = "loading";
  platformNotificationTemplatesMessage = "Loading notification templates from Directus...";
  render();

  try {
    const payload = await requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readNotificationTemplates, {
      query: {
        fields: PLATFORM_NOTIFICATION_TEMPLATE_DIRECTUS_FIELDS,
        sort: "notification_key,locale,-date_updated,-date_created",
        limit: 200,
      },
    });
    platformNotificationTemplates = sortPlatformNotificationTemplates(
      platformDirectusArray(payload).map(normalizePlatformNotificationTemplateRecord),
    );
    platformNotificationTemplatesLoaded = true;
    platformNotificationTemplatesStatus = "ready";
    platformNotificationTemplateFormMode = platformNotificationTemplates.length ? platformNotificationTemplateFormMode : "new";
    ensurePlatformNotificationTemplateSelection();
    const testProvider = getPlatformNotificationTestProvider(platformNotificationTestProviderKey);
    const testTemplate = ensurePlatformNotificationTestTemplateSelection(testProvider);
    if (isPlatformNotificationTemplateProvider(testProvider) && testTemplate && !platformNotificationTestParametersJson.trim()) {
      seedPlatformNotificationTestParametersForTemplate(
        testTemplate,
        getPlatformNotificationTestTargetApp(),
        testProvider,
        platformNotificationTestTargetType,
        getPlatformNotificationAppScope(getPlatformNotificationTestTargetApp()),
      );
    }
    platformNotificationTemplatesMessage = platformNotificationTemplates.length
      ? `Loaded ${platformNotificationTemplates.length} notification template(s).`
      : "No notification templates were returned from Directus.";
  } catch (error) {
    platformNotificationTemplatesStatus = "error";
    platformNotificationTemplatesLoaded = false;
    platformNotificationTemplatesMessage = formatPlatformManagementError(error, "Unable to load notification templates.");
  } finally {
    render();
  }
}

function stringifyTemplateJson(value: unknown[] | Record<string, unknown>): string {
  return JSON.stringify(value, null, 2);
}

function parsePlatformNotificationTemplateJsonField(
  raw: string,
  field: string,
  expected: "array" | "object" | "array-or-object",
): unknown[] | Record<string, unknown> {
  const trimmed = raw.trim();
  const fallback = expected === "array" ? [] : {};
  if (!trimmed) {
    return fallback;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed) as unknown;
  } catch {
    throw new Error(`${field} must be valid JSON.`);
  }
  const isArray = Array.isArray(parsed);
  const isObject = Boolean(asRecord(parsed));
  if (expected === "array" && !isArray) {
    throw new Error(`${field} must be a JSON array.`);
  }
  if (expected === "object" && !isObject) {
    throw new Error(`${field} must be a JSON object.`);
  }
  if (expected === "array-or-object" && !isArray && !isObject) {
    throw new Error(`${field} must be a JSON array or object.`);
  }
  return parsed as unknown[] | Record<string, unknown>;
}

function parsePlatformNotificationTemplateObjectField(raw: string, field: string): Record<string, unknown> {
  return parsePlatformNotificationTemplateJsonField(raw, field, "object") as Record<string, unknown>;
}

function parsePlatformNotificationTemplateArrayField(raw: string, field: string): unknown[] {
  return parsePlatformNotificationTemplateJsonField(raw, field, "array") as unknown[];
}

function parsePlatformNotificationTemplateStringArrayField(raw: string, field: string): string[] {
  return dedupePreserveOrder(
    parsePlatformNotificationTemplateArrayField(raw, field)
      .map((entry) => asString(entry))
      .filter(Boolean),
  );
}

function buildPlatformNotificationTemplatePayload(form: HTMLFormElement): Record<string, unknown> {
  const notificationKey = getValue(form, "notification_key");
  if (!notificationKey) {
    throw new Error("notification_key is required.");
  }
  const name = getValue(form, "name") || notificationKey;
  return {
    notification_key: notificationKey,
    name,
    description: getValue(form, "description"),
    status: normalizePlatformNotificationTemplateStatus(getValue(form, "status")),
    locale: getValue(form, "locale") || "en",
    channels_json: parsePlatformNotificationTemplateStringArrayField(getValue(form, "channels_json"), "channels_json"),
    required_parameters_json: parsePlatformNotificationTemplateJsonField(
      getValue(form, "required_parameters_json"),
      "required_parameters_json",
      "array-or-object",
    ),
    sample_parameters_json: parsePlatformNotificationTemplateObjectField(getValue(form, "sample_parameters_json"), "sample_parameters_json"),
    subject_template: getValue(form, "subject_template"),
    title_template: getValue(form, "title_template"),
    body_template: getValue(form, "body_template"),
    text_template: getValue(form, "text_template"),
    html_template: getValue(form, "html_template"),
    data_template_json: parsePlatformNotificationTemplateObjectField(getValue(form, "data_template_json"), "data_template_json"),
    options_template_json: parsePlatformNotificationTemplateObjectField(getValue(form, "options_template_json"), "options_template_json"),
    assets_json: parsePlatformNotificationTemplateJsonField(getValue(form, "assets_json"), "assets_json", "array-or-object"),
    stylesheets_json: parsePlatformNotificationTemplateJsonField(getValue(form, "stylesheets_json"), "stylesheets_json", "array-or-object"),
    metadata_json: parsePlatformNotificationTemplateObjectField(getValue(form, "metadata_json"), "metadata_json"),
  };
}

async function savePlatformNotificationTemplateFromForm(form: HTMLFormElement): Promise<void> {
  if (platformNotificationTemplatesStatus === "saving") {
    return;
  }
  const existing = getSelectedPlatformNotificationTemplate();
  platformNotificationTemplatesStatus = "saving";
  platformNotificationTemplatesMessage = existing?.id ? "Updating notification template..." : "Creating notification template...";
  render();

  try {
    const payload = buildPlatformNotificationTemplatePayload(form);
    let savedId = existing?.id ?? "";
    if (existing?.id) {
      const response = await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.updateNotificationTemplate, {
        path: { id: existing.id },
        body: payload,
      });
      const saved = asRecord(platformDirectusItem(response));
      savedId = asString(saved?.id, existing.id);
      setToast(`Updated notification template ${asString(payload.notification_key)}.`, "success");
    } else {
      const id = createUuid();
      const response = await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.createNotificationTemplate, {
        body: { id, ...payload },
      });
      const saved = asRecord(platformDirectusItem(response));
      savedId = asString(saved?.id, id);
      setToast(`Created notification template ${asString(payload.notification_key)}.`, "success");
    }
    platformNotificationTemplateFormMode = "existing";
    selectedPlatformNotificationTemplateId = savedId;
    await loadPlatformNotificationTemplates(true);
    if (savedId && platformNotificationTemplates.some((template) => template.id === savedId)) {
      selectedPlatformNotificationTemplateId = savedId;
    }
    ensurePlatformNotificationTemplateSelection();
    platformNotificationTemplatesStatus = "ready";
  } catch (error) {
    platformNotificationTemplatesStatus = "error";
    platformNotificationTemplatesMessage = formatPlatformManagementError(error, "Unable to save notification template.");
    setToast(platformNotificationTemplatesMessage, "error");
    render();
  }
}

async function archiveSelectedPlatformNotificationTemplate(): Promise<void> {
  const existing = getSelectedPlatformNotificationTemplate();
  if (!existing?.id || platformNotificationTemplatesStatus === "saving") {
    return;
  }
  platformNotificationTemplatesStatus = "saving";
  platformNotificationTemplatesMessage = `Archiving ${existing.notification_key}...`;
  render();

  try {
    await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.updateNotificationTemplate, {
      path: { id: existing.id },
      body: { status: "archived" },
    });
    setToast(`Archived notification template ${existing.notification_key}.`, "success");
    await loadPlatformNotificationTemplates(true);
    platformNotificationTemplatesStatus = "ready";
  } catch (error) {
    platformNotificationTemplatesStatus = "error";
    platformNotificationTemplatesMessage = formatPlatformManagementError(error, "Unable to archive notification template.");
    setToast(platformNotificationTemplatesMessage, "error");
    render();
  }
}

function getSelectedPlatformOrganization(): PlatformOrganization | null {
  if (creatingPlatformOrganization) {
    return null;
  }
  const organizationOptions = getPlatformOrganizationOptions();
  if (editingPlatformOrganizationId) {
    const selected = organizationOptions.find((entry) => entry.id === editingPlatformOrganizationId);
    if (selected) {
      return selected;
    }
  }
  return organizationOptions[0] ?? null;
}

function getEditingPlatformApp(): PlatformApp | null {
  if (!editingPlatformAppId) {
    return null;
  }
  return platformApps.find((app) => app.id === editingPlatformAppId) ?? null;
}

function getSelectedPlatformDetailApp(): PlatformApp | null {
  if (!selectedPlatformAppDetailId) {
    return null;
  }
  return platformApps.find((app) => app.id === selectedPlatformAppDetailId) ?? null;
}

function normalizePlatformAppKey(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 46)
    .replace(/-+$/g, "");
  return normalized || "app";
}

function formatPlatformHostname(appKey: string, domain: string, pattern: string): string {
  const normalizedApp = normalizePlatformAppKey(appKey);
  const normalizedDomain = domain.replace(/^https?:\/\//i, "").replace(/\/+$/, "").trim() || DEFAULT_PLATFORM_DOMAIN;
  return pattern
    .replace(/\{app\}/g, normalizedApp)
    .replace(/\{name\}/g, normalizedApp)
    .replace(/\{domain\}/g, normalizedDomain)
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")
    .trim();
}

function formatPlatformSubdomainHostname(subdomain: string, domain: string): string {
  const normalizedSubdomain = normalizePlatformAppKey(subdomain);
  const normalizedDomain = domain.replace(/^https?:\/\//i, "").replace(/\/+$/, "").trim() || DEFAULT_PLATFORM_DOMAIN;
  return `${normalizedSubdomain}.${normalizedDomain}`;
}

function getPlatformHostnameSubdomain(hostname: string, domain: string, fallback: string): string {
  const normalizedDomain = domain.replace(/^https?:\/\//i, "").replace(/\/+$/, "").trim() || DEFAULT_PLATFORM_DOMAIN;
  const normalizedHostname = hostname
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .replace(/\/+$/, "")
    .trim()
    .toLowerCase();
  const suffix = `.${normalizedDomain.toLowerCase()}`;
  if (normalizedHostname.endsWith(suffix)) {
    const subdomain = normalizedHostname.slice(0, -suffix.length);
    if (subdomain) {
      return normalizePlatformAppKey(subdomain);
    }
  }
  return normalizePlatformAppKey(fallback);
}

function buildPlatformCacheRefreshUrl(baseUrl: string): string {
  const normalized = baseUrl.trim().replace(/\/+$/, "");
  return normalized ? `${normalized}/api/cache/refresh?mode=refresh` : "";
}

function getNestedValue(source: Record<string, unknown>, paths: string[][]): unknown {
  for (const path of paths) {
    let current: unknown = source;
    for (const segment of path) {
      current = asRecord(current)?.[segment];
    }
    if (current !== undefined && current !== null) {
      return current;
    }
  }
  return undefined;
}

function getNestedString(source: Record<string, unknown>, paths: string[][]): string {
  const value = getNestedValue(source, paths);
  if (typeof value === "string") {
    return value.trim();
  }
  return "";
}

function getSelectedPlatformSettingsValue(paths: string[][], fallback: string): string {
  const organization = getSelectedPlatformOrganization();
  if (!organization) {
    return fallback;
  }
  return getNestedString(organization.settings_json, paths) || fallback;
}

function getDefaultPlatformOrganizationSettings(): Record<string, unknown> {
  return {
    appRepository: {
      repository: platformManagementConfig.defaultTemplateSourceRepo,
      ref: platformManagementConfig.defaultTemplateRef,
    },
    terraform: {
      deploymentStrategy: platformManagementConfig.defaultDeploymentStrategy,
      project: "",
    },
    deployment: {
      productionHostnamePattern: platformManagementConfig.productionHostnamePattern,
      previewHostnamePattern: platformManagementConfig.previewHostnamePattern,
    },
    notifications: {
      operationFallbackChannels: [],
    },
  };
}

function getSelectedOrganizationNotificationFallbackChannels(): PlatformNotificationFallbackChannel[] {
  const organization = getSelectedPlatformOrganization();
  if (!organization) {
    return [];
  }
  return dedupePreserveOrder(
    asStringList(
      getNestedValue(organization.settings_json, [
        ["notifications", "operationFallbackChannels"],
        ["notifications", "operation_fallback_channels"],
        ["notifications", "fallbackChannels"],
        ["notifications", "fallback_channels"],
      ]),
    )
      .map((entry) => entry.trim().toLowerCase())
      .filter(isNotificationFallbackChannel),
  ) as PlatformNotificationFallbackChannel[];
}

function getPlatformNotificationFallbackChannels(): PlatformNotificationFallbackChannel[] {
  return [...resolveNotificationPreferences().fallback_channels];
}

function getStringFromRecords(records: Array<Record<string, unknown> | null | undefined>, keys: string[]): string {
  for (const record of records) {
    if (!record) {
      continue;
    }
    for (const key of keys) {
      const value = asString(record[key]);
      if (value) {
        return value;
      }
    }
  }
  return "";
}

function readPlatformUserIdentityRecords(): Array<Record<string, unknown> | null | undefined> {
  const contractSnapshot = readContractAuthSnapshot();
  return [
    {
      sub: contractSnapshot.subject,
      session_id: contractSnapshot.sessionId,
      auth_status: contractSnapshot.status,
      roles: contractSnapshot.roles,
      permissions: contractSnapshot.permissions,
    },
    asRecord(contractSnapshot.profile),
  ];
}

function readPlatformNotificationUserHint(): PlatformBrowserNotificationContext["user"] {
  const records = readPlatformUserIdentityRecords();
  if (records.length === 0) {
    return { user_id: "", email: "", phone: "", display_name: "" };
  }
  const email = getStringFromRecords(records, ["email", "user_email", "mail"]);
  const preferredUsername = getStringFromRecords(records, ["preferred_username", "preferredUsername", "username"]);
  return {
    user_id: getStringFromRecords(records, ["suncoast_identity_id", "x-hasura-user-id", "sub", "subject", "user_id", "userId", "id"]),
    email: email || (preferredUsername.includes("@") ? preferredUsername : ""),
    phone: getStringFromRecords(records, ["phone_number", "phoneNumber", "phone", "mobile", "mobile_phone", "mobilePhone"]),
    display_name: getStringFromRecords(records, ["name", "display_name", "displayName"]) || preferredUsername,
  };
}

function createPlatformBrowserNotificationContextBase(
  app: Pick<PlatformApp, "id">,
  operationType: PlatformOperationType,
): PlatformBrowserNotificationContext {
  const contextId = createUuid();
  const notificationPreferences = resolveNotificationPreferences();
  const user = readPlatformNotificationUserHint();
  return {
    context_id: contextId,
    thread_id: `platform-operation-request:${contextId}`,
    notification_app_id: app.id,
    requested_at: new Date().toISOString(),
    preferred_channels: [...notificationPreferences.channel_order],
    fallback_channels: [...notificationPreferences.fallback_channels],
    notification_preferences: notificationPreferences,
    user,
    browser_push: {
      supported: false,
      available: false,
      reason: "not_checked",
      permission: "unsupported",
      secure_context: Boolean(window.isSecureContext),
      service_worker_supported: typeof navigator !== "undefined" && "serviceWorker" in navigator,
      push_manager_supported: typeof window !== "undefined" && "PushManager" in window,
      notification_supported: typeof window !== "undefined" && "Notification" in window,
      service_worker_ready: false,
      browser_installation_id: "",
      subscription_id: null,
      registration_status: "not_attempted",
      registration_error: null,
    },
  };
}

function normalizePlatformNotificationPermission(value: unknown, fallback: NotificationPermission | "unsupported"): NotificationPermission | "unsupported" {
  const normalized = asString(value, fallback);
  if (normalized === "granted" || normalized === "denied" || normalized === "default" || normalized === "unsupported") {
    return normalized;
  }
  return fallback;
}

function normalizePlatformBrowserRegistrationStatus(
  value: unknown,
  fallback: PlatformBrowserNotificationContext["browser_push"]["registration_status"],
): PlatformBrowserNotificationContext["browser_push"]["registration_status"] {
  const normalized = asString(value, fallback);
  if (normalized === "not_attempted" || normalized === "registered" || normalized === "failed") {
    return normalized;
  }
  return fallback;
}

function normalizePlatformNotificationFallbackChannels(
  value: unknown,
  fallback: PlatformNotificationFallbackChannel[],
): PlatformNotificationFallbackChannel[] {
  const channels = asStringList(value)
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry): entry is PlatformNotificationFallbackChannel => entry === "email" || entry === "sms");
  const deduped = dedupePreserveOrder(channels) as PlatformNotificationFallbackChannel[];
  return deduped.length > 0 ? deduped : fallback;
}

async function resolveContractNotificationContext(
  app: Pick<PlatformApp, "id">,
  operationType: PlatformOperationType,
  requestPermission = false,
): Promise<NotificationContext> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "notifications");

  if (requestPermission) {
    const permissionResult = await runtime.services.notifications.requestPermission();
    if (!permissionResult.ok) {
      runtime.services.telemetry.error(permissionResult.error, {
        service: "notifications",
        operationType,
        action: "requestPermission",
      });
      throw new Error(`Shell notifications permission request failed: ${permissionResult.error.message}`);
    }
  }

  const result = await runtime.services.notifications.ensureRegistered({
    appId: app.id,
    tags: ["internal-operations", `operation:${operationType}`],
  });
  if (result.ok) {
    if (!contractNotificationsActiveReported) {
      contractNotificationsActiveReported = true;
      runtime.services.telemetry.event("mfe.internal.operations.contract_notifications_active", {
        service: "notifications",
        serviceWorkerOwner: "shell",
        subscriptionOwner: "shell",
      });
    }
    return result.value;
  }

  runtime.services.telemetry.error(result.error, {
    service: "notifications",
    operationType,
  });
  throw new Error(`Shell notifications contract failed: ${result.error.message}`);
}

function createPlatformBrowserNotificationContextFromContract(
  contractContext: NotificationContext,
  app: Pick<PlatformApp, "id">,
  operationType: PlatformOperationType,
  registrationError?: string,
): PlatformBrowserNotificationContext {
  const base = createPlatformBrowserNotificationContextBase(app, operationType);
  const permission = normalizePlatformNotificationPermission(
    contractContext.permission,
    base.browser_push.permission,
  );
  const available = contractContext.available === true;
  return finalizePlatformBrowserNotificationContext({
    ...base,
    browser_push: {
      ...base.browser_push,
      supported: permission !== "unsupported",
      available,
      reason: contractContext.reason || (available ? "browser_push_registered" : `permission_${permission}`),
      permission,
      service_worker_ready: available,
      browser_installation_id: contractContext.installationId || base.browser_push.browser_installation_id,
      subscription_id: contractContext.subscriptionId || null,
      registration_status: available ? "registered" : registrationError ? "failed" : "not_attempted",
      registration_error: registrationError || null,
    },
  });
}

function finalizePlatformBrowserNotificationContext(
  context: PlatformBrowserNotificationContext,
): PlatformBrowserNotificationContext {
  const notificationPreferences = resolveNotificationPreferences();
  const preferredChannels = notificationPreferences.channel_order.filter((channel) =>
    channel !== "browser_push" || context.browser_push.available
  );
  const effectivePreferredChannels = preferredChannels.length > 0
    ? preferredChannels
    : notificationPreferences.channel_order.filter((channel) => channel !== "browser_push");
  context.notification_preferences = {
    ...notificationPreferences,
    channel_order: [...notificationPreferences.channel_order],
    fallback_channels: [...notificationPreferences.fallback_channels],
  };
  context.preferred_channels = [...effectivePreferredChannels];
  context.fallback_channels = context.preferred_channels
    .slice(1)
    .filter(isNotificationFallbackChannel);
  return context;
}

async function resolvePlatformBrowserNotificationContext(
  app: Pick<PlatformApp, "id">,
  operationType: PlatformOperationType,
  requestPermission = false,
): Promise<PlatformBrowserNotificationContext> {
  const contractContext = await resolveContractNotificationContext(app, operationType, requestPermission);
  return createPlatformBrowserNotificationContextFromContract(contractContext, app, operationType);
}

function getPlatformNotificationFormValue(form: HTMLFormElement | null | undefined, name: string): string {
  const control = form?.elements.namedItem(name);
  if (
    control instanceof HTMLInputElement ||
    control instanceof HTMLSelectElement ||
    control instanceof HTMLTextAreaElement
  ) {
    return control.value.trim();
  }
  return "";
}

function getPlatformNotificationSelectedAppId(form?: HTMLFormElement | null): string {
  const formAppId = getPlatformNotificationFormValue(form, "notification_app_id");
  if (formAppId) {
    return formAppId;
  }
  const pageSelect = document.querySelector<HTMLSelectElement>(".platform-notifications-page select[name='notification_app_id']");
  return pageSelect?.value || platformNotificationTargetAppId || selectedPlatformAppDetailId || editingPlatformAppId || "";
}

function getPlatformNotificationSelectedOrganizationId(form?: HTMLFormElement | null): string {
  const formOrganizationId = getPlatformNotificationFormValue(form, "notification_organization_id");
  if (formOrganizationId) {
    return formOrganizationId;
  }
  const pageSelect = document.querySelector<HTMLSelectElement>(".platform-notifications-page select[name='notification_organization_id']");
  return pageSelect?.value || platformNotificationTargetOrganizationId || getSelectedPlatformOrganization()?.id || "";
}

function getPlatformNotificationTestTargetApp(form?: HTMLFormElement | null): PlatformApp | null {
  const selectedAppId = getPlatformNotificationSelectedAppId(form);
  if (selectedAppId) {
    const selected = platformApps.find((app) => app.id === selectedAppId);
    if (selected) {
      return selected;
    }
  }
  return getSelectedPlatformDetailApp() ?? getEditingPlatformApp() ?? getPlatformNotificationCurrentHostApp() ?? platformApps[0] ?? null;
}

function getPlatformNotificationAppScope(
  app: PlatformApp | null,
  form?: HTMLFormElement | null,
): { organizationId: string; appId: string } | null {
  const organizationId = getPlatformNotificationFormValue(form, "notification_organization_id") ||
    getPlatformNotificationSelectedOrganizationId(form) ||
    platformNotificationTargetOrganizationId ||
    app?.organization_id ||
    getSelectedPlatformOrganization()?.id ||
    "";
  const appId = getPlatformNotificationFormValue(form, "notification_app_id") || app?.id || "";
  return appId ? { organizationId, appId } : null;
}

function resetPlatformNotificationTestState(message = "Check this browser before sending a test notification."): void {
  platformNotificationTestStatus = "idle";
  platformNotificationTestMessage = message;
  platformNotificationTestRequestId = "";
  platformNotificationTestCorrelationId = "";
  platformNotificationTestContext = null;
  platformNotificationTestBrowserSubscriptionId = "";
  platformNotificationTestUserTarget = "";
  platformNotificationTestParametersJson = "";
  platformNotificationSubscriptionSearchStatus = "idle";
  platformNotificationSubscriptionSearchMessage = "";
  platformNotificationSubscriptionSearchResults = [];
}

function setPlatformNotificationTargetApp(appId: string, organizationId = ""): void {
  const normalizedAppId = appId || null;
  const normalizedOrganizationId = organizationId || getSelectedPlatformOrganization()?.id || platformNotificationTargetOrganizationId || null;
  if (
    platformNotificationTargetAppId === normalizedAppId &&
    platformNotificationTargetOrganizationId === normalizedOrganizationId
  ) {
    return;
  }
  platformNotificationTargetAppId = normalizedAppId;
  platformNotificationTargetOrganizationId = normalizedOrganizationId;
  resetPlatformNotificationTestState("Check this browser for the selected app before sending a test notification.");
  clearPlatformNotificationSubscriptionBrowserState("Load subscription stats or browse records for the selected app.");
}

function setPlatformNotificationTargetOrganization(organizationId: string): void {
  const normalizedOrganizationId = organizationId || null;
  if (platformNotificationTargetOrganizationId === normalizedOrganizationId) {
    return;
  }
  platformNotificationTargetOrganizationId = normalizedOrganizationId;
  resetPlatformNotificationTestState("Check this browser for the selected organization before sending a test notification.");
  clearPlatformNotificationSubscriptionBrowserState("Load subscription stats or browse records for the selected organization.");
}

function ensurePlatformNotificationTargetAppFallback(): void {
  const selectedApp = platformNotificationTargetAppId
    ? platformApps.find((app) => app.id === platformNotificationTargetAppId) ?? null
    : null;
  if (selectedApp) {
    if (!platformNotificationTargetOrganizationId) {
      platformNotificationTargetOrganizationId = selectedApp.organization_id ?? getSelectedPlatformOrganization()?.id ?? null;
    }
    return;
  }
  const fallbackApp = getSelectedPlatformDetailApp() ?? getEditingPlatformApp() ?? getPlatformNotificationCurrentHostApp() ?? platformApps[0] ?? null;
  platformNotificationTargetAppId = fallbackApp?.id ?? null;
  platformNotificationTargetOrganizationId = fallbackApp?.organization_id ?? getSelectedPlatformOrganization()?.id ?? null;
}

function getPlatformNotificationCurrentHostApp(): PlatformApp | null {
  const host = window.location.hostname.toLowerCase();
  if (!host) {
    return null;
  }
  return platformApps.find((app) => {
    const productionHost = platformNotificationHostFromAppValue(app.production_hostname || app.production_url);
    const previewHost = platformNotificationHostFromAppValue(app.preview_hostname || app.preview_url);
    return productionHost === host || previewHost === host;
  }) ?? null;
}

function getInternalOperationsNotificationApp(): PlatformApp | null {
  const currentHostApp = getPlatformNotificationCurrentHostApp();
  if (
    currentHostApp?.keycloak_realm === "internal"
    && currentHostApp.app_key === "internal"
    && currentHostApp.status === "active"
  ) {
    return currentHostApp;
  }
  return platformApps.find((app) =>
    app.keycloak_realm === "internal"
    && app.app_key === "internal"
    && app.status === "active"
  ) ?? null;
}

function platformNotificationHostFromAppValue(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return "";
  }
  if (!normalized.includes("://")) {
    return normalized.split("/")[0];
  }
  try {
    return new URL(normalized).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function getPlatformOrganizationOptions(): PlatformOrganization[] {
  const organizationsById = new Map<string, PlatformOrganization>();
  for (const organization of platformOrganizations) {
    if (organization.id) {
      organizationsById.set(organization.id, organization);
    }
  }
  for (const app of platformApps) {
    if (!app.organization_id || organizationsById.has(app.organization_id)) {
      continue;
    }
    const label = app.organization_label || app.organization_id;
    organizationsById.set(app.organization_id, {
      id: app.organization_id,
      organization_key: label,
      name: label,
      status: "active",
      description: "",
      default_domain: app.domain || platformManagementConfig.defaultDomain,
      default_keycloak_realm: app.keycloak_realm,
      default_cloud_provider: app.cloud_provider || platformManagementConfig.defaultCloudProvider,
      settings_json: {},
      date_created: app.date_created,
      date_updated: app.date_updated,
    });
  }
  return [...organizationsById.values()].sort((left, right) => {
    const leftLabel = left.name || left.organization_key || left.id;
    const rightLabel = right.name || right.organization_key || right.id;
    return leftLabel.localeCompare(rightLabel);
  });
}

function getPlatformNotificationTestTargetLabel(app: PlatformApp | null): string {
  if (!app) {
    return "no app selected";
  }
  return `${app.keycloak_realm}/${app.app_key}`;
}

function formatPlatformNotificationTestReason(reason: string): string {
  return reason
    .replace(/^permission_/, "permission ")
    .replace(/_/g, " ")
    .trim() || "not available";
}

function getPlatformNotificationTestUnavailableMessage(
  context: PlatformBrowserNotificationContext,
  app: PlatformApp,
): string {
  const reason = context.browser_push.registration_error ||
    formatPlatformNotificationTestReason(context.browser_push.reason);
  if (context.browser_push.permission === "default") {
    return `Browser push is waiting for permission for ${getPlatformNotificationTestTargetLabel(app)}. Enable notifications from the dock first.`;
  }
  if (context.browser_push.permission === "denied") {
    return `Browser push permission is blocked for ${getPlatformNotificationTestTargetLabel(app)}. Update the browser site permission before testing.`;
  }
  return `Browser push is not ready for ${getPlatformNotificationTestTargetLabel(app)}: ${reason}.`;
}

function normalizePlatformNotificationQueueResponse(payload: unknown): PlatformNotificationQueueResponse {
  const envelope = asRecord(payload) ?? {};
  const source = asRecord(envelope.body) ?? envelope;
  return {
    ok: asBooleanValue(source.ok) ?? false,
    duplicate: asBooleanValue(source.duplicate) ?? false,
    notification_request_id: asString(source.notification_request_id),
    status: asString(source.status),
    correlation_id: asString(source.correlation_id),
    queue_topic: asString(source.queue_topic),
  };
}

function normalizePlatformNotificationSubscriptionSearchField(value: unknown): PlatformNotificationSubscriptionSearchField {
  const normalized = asString(value, "").trim();
  if (normalized === "name") {
    return "display_name";
  }
  if (normalized === "id" || normalized === "user_id" || normalized === "email" || normalized === "display_name") {
    return normalized;
  }
  return "all";
}

function normalizePlatformNotificationSubscriptionBrowseField(value: unknown): PlatformNotificationSubscriptionBrowseField {
  const normalized = asString(value, "").trim();
  if (
    normalized === "id" ||
    normalized === "user_id" ||
    normalized === "email" ||
    normalized === "display_name" ||
    normalized === "name" ||
    normalized === "browser_installation_id" ||
    normalized === "source"
  ) {
    return normalized === "name" ? "display_name" : normalized;
  }
  return "all";
}

function normalizePlatformNotificationSubscriptionDateField(value: unknown): PlatformNotificationSubscriptionDateField {
  const normalized = asString(value, "").trim();
  if (normalized === "date_created" || normalized === "date_updated" || normalized === "expiration_time") {
    return normalized;
  }
  return "last_seen_at";
}

function normalizePlatformNotificationSubscriptionDatePreset(value: unknown): PlatformNotificationSubscriptionDatePreset {
  const normalized = asString(value, "").trim();
  if (
    normalized === "all" ||
    normalized === "last_hour" ||
    normalized === "last_24_hours" ||
    normalized === "today" ||
    normalized === "this_week" ||
    normalized === "last_7_days" ||
    normalized === "custom"
  ) {
    return normalized;
  }
  return "last_24_hours";
}

function normalizePlatformNotificationSubscriptionBooleanFilter(value: unknown): PlatformNotificationSubscriptionBooleanFilter {
  const normalized = asString(value, "").trim();
  if (normalized === "yes" || normalized === "no") {
    return normalized;
  }
  return "any";
}

function normalizePlatformNotificationSubscriptionDateBucket(value: unknown): PlatformNotificationSubscriptionDateBucket {
  const normalized = asString(value, "").trim();
  if (normalized === "day" || normalized === "week") {
    return normalized;
  }
  return "hour";
}

function platformDirectusRelationId(value: unknown): string {
  const relation = asRecord(value);
  return relation ? asString(relation.id) : asString(value);
}

function platformNotificationSubscriptionMetadata(value: unknown): Record<string, unknown> {
  return asRecord(asRecord(value)?.metadata_json) ?? {};
}

function platformNotificationSubscriptionCapabilities(value: unknown): Record<string, unknown> {
  return asRecord(asRecord(value)?.capabilities_json) ?? {};
}

function platformNotificationSubscriptionLink(value: unknown): Record<string, unknown> | null {
  const source = asRecord(value);
  const direct = asRecord(source?.notification_link);
  if (direct) {
    return direct;
  }
  return asRecord(platformNotificationSubscriptionMetadata(value).notification_link);
}

function platformNotificationSubscriptionDisplayName(value: unknown): string {
  const source = asRecord(value);
  const metadata = platformNotificationSubscriptionMetadata(value);
  const link = platformNotificationSubscriptionLink(value);
  return asString(source?.display_name) || asString(metadata.display_name) || asString(link?.display_name);
}

function normalizePlatformNotificationBrowserSubscriptionSearchResult(value: unknown): PlatformNotificationBrowserSubscriptionSearchResult | null {
  const source = asRecord(value);
  const id = asString(source?.id);
  if (!source || !id) {
    return null;
  }
  return {
    id,
    browser_installation_id: asString(source.browser_installation_id),
    user_id: asString(source.user_id),
    user_email: asString(source.user_email),
    is_preferred: asBooleanValue(source.is_preferred) ?? false,
    is_notification_target: asBooleanValue(source.is_notification_target) ?? false,
    browser_push_device_target: isResolvedNotificationDeviceTarget(asString(source.browser_push_device_target))
      ? asString(source.browser_push_device_target) as ResolvedNotificationDeviceTarget
      : "",
    display_name: platformNotificationSubscriptionDisplayName(source),
    user_agent: asString(source.user_agent),
    source: asString(source.source),
    organization_id: platformDirectusRelationId(source.organization_id),
    app_id: platformDirectusRelationId(source.app_id),
    status: asString(source.status),
    permission: asString(source.permission),
    last_seen_at: asString(source.last_seen_at),
    date_created: asString(source.date_created),
    date_updated: asString(source.date_updated),
  };
}

function normalizePlatformNotificationBrowserSubscriptionBrowseResult(value: unknown): PlatformNotificationBrowserSubscriptionBrowseResult | null {
  const source = asRecord(value);
  const base = normalizePlatformNotificationBrowserSubscriptionSearchResult(source);
  if (!base || !source) {
    return null;
  }
  const fallbackChannels = asStringList(source.fallback_channels ?? source.fallback_channels_json);
  const notificationLink = platformNotificationSubscriptionLink(source);
  const capabilities = platformNotificationSubscriptionCapabilities(source);
  const endpointHash = asString(source.endpoint_hash);
  return {
    ...base,
    source: asString(source.source),
    user_agent: asString(source.user_agent),
    has_endpoint: asBooleanValue(source.has_endpoint) ?? Boolean(endpointHash),
    endpoint_hash_prefix: asString(source.endpoint_hash_prefix) || endpointHash.slice(0, 12),
    expiration_time: asString(source.expiration_time),
    fallback_channels: fallbackChannels,
    persistent: asBooleanValue(source.persistent) ?? asBooleanValue(notificationLink?.persistent),
    notification_link: notificationLink,
    capability_reason: asString(source.capability_reason) || asString(capabilities.reason),
    registration_status: asString(source.registration_status) || asString(capabilities.registration_status),
    fallback_required: asBooleanValue(source.fallback_required) ?? asBooleanValue(capabilities.fallback_required),
    disabled_by_user: asBooleanValue(source.disabled_by_user) ?? asBooleanValue(capabilities.disabled_by_user),
  };
}

function normalizePlatformNotificationBrowserSubscriptionSearchResults(payload: unknown): PlatformNotificationBrowserSubscriptionSearchResult[] {
  const envelope = asRecord(payload) ?? {};
  const source = asRecord(envelope.body) ?? envelope;
  const rawItems = platformDirectusArray(source);
  return rawItems
    .map(normalizePlatformNotificationBrowserSubscriptionSearchResult)
    .filter((entry): entry is PlatformNotificationBrowserSubscriptionSearchResult => Boolean(entry));
}

function unwrapPlatformActionPayload(payload: unknown): Record<string, unknown> {
  const envelope = asRecord(payload) ?? {};
  return asRecord(envelope.body) ?? envelope;
}

function normalizePlatformNotificationSubscriptionBrowseResponse(payload: unknown): PlatformNotificationSubscriptionBrowseResponse {
  const source = unwrapPlatformActionPayload(payload);
  const rawItems = platformDirectusArray(source);
  return {
    browser_subscriptions: rawItems
      .map(normalizePlatformNotificationBrowserSubscriptionBrowseResult)
      .filter((entry): entry is PlatformNotificationBrowserSubscriptionBrowseResult => Boolean(entry)),
    total_records: Math.max(0, Math.floor(asNumberValue(source.total_records, 0))),
    matching_records: Math.max(0, Math.floor(asNumberValue(source.matching_records, 0))),
    matching_records_exact: asBooleanValue(source.matching_records_exact) ?? true,
    count: Math.max(0, Math.floor(asNumberValue(source.count, rawItems.length))),
    limit: Math.max(1, Math.floor(asNumberValue(source.limit, platformNotificationSubscriptionBrowseFilters.limit))),
    offset: Math.max(0, Math.floor(asNumberValue(source.offset, platformNotificationSubscriptionBrowseOffset))),
    next_offset: source.next_offset === null || source.next_offset === undefined
      ? null
      : Math.max(0, Math.floor(asNumberValue(source.next_offset, 0))),
    scanned_records: Math.max(0, Math.floor(asNumberValue(source.scanned_records, rawItems.length))),
    scan_limit: Math.max(1, Math.floor(asNumberValue(source.scan_limit, platformNotificationSubscriptionBrowseFilters.scanLimit))),
    scan_truncated: asBooleanValue(source.scan_truncated) ?? false,
  };
}

function normalizeNumberRecord(value: unknown): Record<string, number> {
  const source = asRecord(value) ?? {};
  return Object.fromEntries(
    Object.entries(source)
      .map(([key, entry]) => [key, Math.max(0, Math.floor(asNumberValue(entry, 0)))]),
  );
}

function normalizePlatformNotificationSubscriptionStats(payload: unknown): PlatformNotificationSubscriptionStats {
  const source = asRecord(unwrapPlatformActionPayload(payload).stats) ?? unwrapPlatformActionPayload(payload);
  const persistentCounts = asRecord(source.persistent_counts) ?? {};
  return {
    total_records: Math.max(0, Math.floor(asNumberValue(source.total_records, 0))),
    matching_records: Math.max(0, Math.floor(asNumberValue(source.matching_records, 0))),
    matching_records_exact: asBooleanValue(source.matching_records_exact) ?? true,
    scanned_records: Math.max(0, Math.floor(asNumberValue(source.scanned_records, 0))),
    scan_limit: Math.max(1, Math.floor(asNumberValue(source.scan_limit, platformNotificationSubscriptionBrowseFilters.scanLimit))),
    scan_truncated: asBooleanValue(source.scan_truncated) ?? false,
    unique_display_names: Math.max(0, Math.floor(asNumberValue(source.unique_display_names, 0))),
    unique_browser_installations: Math.max(0, Math.floor(asNumberValue(source.unique_browser_installations, 0))),
    unique_user_ids: Math.max(0, Math.floor(asNumberValue(source.unique_user_ids, 0))),
    unique_user_emails: Math.max(0, Math.floor(asNumberValue(source.unique_user_emails, 0))),
    status_counts: normalizeNumberRecord(source.status_counts),
    permission_counts: normalizeNumberRecord(source.permission_counts),
    source_counts: normalizeNumberRecord(source.source_counts),
    persistent_counts: {
      persistent: Math.max(0, Math.floor(asNumberValue(persistentCounts.persistent, 0))),
      non_persistent: Math.max(0, Math.floor(asNumberValue(persistentCounts.non_persistent, 0))),
      unknown: Math.max(0, Math.floor(asNumberValue(persistentCounts.unknown, 0))),
    },
    display_name_initial_counts: normalizeNumberRecord(source.display_name_initial_counts),
    date_buckets: normalizeNumberRecord(source.date_buckets),
  };
}

function platformDirectusMeta(payload: unknown): Record<string, unknown> {
  let current = payload;
  for (let depth = 0; depth < 6; depth += 1) {
    if (typeof current === "string") {
      const parsed = parseJsonPayload(current);
      if (parsed === null) {
        return {};
      }
      current = parsed;
      continue;
    }
    const record = asRecord(current);
    if (!record) {
      return {};
    }
    const meta = asRecord(record.meta);
    if (meta) {
      return meta;
    }
    const next = record.body ?? record.response ?? record.result ?? record.payload;
    if (next === undefined || next === null || next === current) {
      return {};
    }
    current = next;
  }
  return {};
}

function platformDirectusMetaNumber(payload: unknown, keys: string[], fallback: number): number {
  const meta = platformDirectusMeta(payload);
  for (const key of keys) {
    const value = meta[key];
    const count = Math.floor(asNumberValue(value, Number.NaN));
    if (Number.isFinite(count) && count >= 0) {
      return count;
    }
  }
  return fallback;
}

function platformNotificationSubscriptionDateValue(
  result: PlatformNotificationBrowserSubscriptionBrowseResult,
  field: PlatformNotificationSubscriptionDateField,
): string {
  if (field === "date_created") {
    return result.date_created;
  }
  if (field === "date_updated") {
    return result.date_updated;
  }
  if (field === "expiration_time") {
    return result.expiration_time;
  }
  return result.last_seen_at;
}

function platformNotificationDateBucket(
  value: string,
  bucket: PlatformNotificationSubscriptionDateBucket,
): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return null;
  }
  if (bucket === "hour") {
    date.setUTCMinutes(0, 0, 0);
    return date.toISOString();
  }
  if (bucket === "day") {
    date.setUTCHours(0, 0, 0, 0);
    return date.toISOString().slice(0, 10);
  }
  const day = date.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + mondayOffset);
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString().slice(0, 10);
}

function incrementPlatformNotificationCount(counts: Record<string, number>, key: string): void {
  counts[key] = (counts[key] ?? 0) + 1;
}

function platformNotificationDisplayInitial(displayName: string): string {
  const first = displayName.trim()[0]?.toUpperCase();
  if (!first) {
    return "(blank)";
  }
  return /^[A-Z0-9]$/.test(first) ? first : "#";
}

function buildPlatformNotificationSubscriptionStatsFromRecords(
  records: PlatformNotificationBrowserSubscriptionBrowseResult[],
  matchingRecords: number,
  filters: PlatformNotificationSubscriptionBrowseFilters,
): PlatformNotificationSubscriptionStats {
  const uniqueDisplayNames = new Set<string>();
  const uniqueBrowserInstallations = new Set<string>();
  const uniqueUserIds = new Set<string>();
  const uniqueUserEmails = new Set<string>();
  const statusCounts: Record<string, number> = {};
  const permissionCounts: Record<string, number> = {};
  const sourceCounts: Record<string, number> = {};
  const displayNameInitialCounts: Record<string, number> = {};
  const dateBuckets: Record<string, number> = {};
  const persistentCounts = { persistent: 0, non_persistent: 0, unknown: 0 };

  for (const record of records) {
    if (record.display_name) {
      uniqueDisplayNames.add(record.display_name.toLowerCase());
    }
    if (record.browser_installation_id) {
      uniqueBrowserInstallations.add(record.browser_installation_id);
    }
    if (record.user_id) {
      uniqueUserIds.add(record.user_id);
    }
    if (record.user_email) {
      uniqueUserEmails.add(record.user_email.toLowerCase());
    }
    incrementPlatformNotificationCount(statusCounts, record.status || "(blank)");
    incrementPlatformNotificationCount(permissionCounts, record.permission || "(blank)");
    incrementPlatformNotificationCount(sourceCounts, record.source || "(blank)");
    incrementPlatformNotificationCount(displayNameInitialCounts, platformNotificationDisplayInitial(record.display_name));

    if (record.persistent === true) {
      persistentCounts.persistent += 1;
    } else if (record.persistent === false) {
      persistentCounts.non_persistent += 1;
    } else {
      persistentCounts.unknown += 1;
    }

    const bucketKey = platformNotificationDateBucket(
      platformNotificationSubscriptionDateValue(record, filters.dateField),
      filters.bucket,
    );
    if (bucketKey) {
      incrementPlatformNotificationCount(dateBuckets, bucketKey);
    }
  }

  const scanTruncated = matchingRecords > records.length;
  return {
    total_records: matchingRecords,
    matching_records: matchingRecords,
    matching_records_exact: !scanTruncated,
    scanned_records: records.length,
    scan_limit: filters.scanLimit,
    scan_truncated: scanTruncated,
    unique_display_names: uniqueDisplayNames.size,
    unique_browser_installations: uniqueBrowserInstallations.size,
    unique_user_ids: uniqueUserIds.size,
    unique_user_emails: uniqueUserEmails.size,
    status_counts: statusCounts,
    permission_counts: permissionCounts,
    source_counts: sourceCounts,
    persistent_counts: persistentCounts,
    display_name_initial_counts: displayNameInitialCounts,
    date_buckets: dateBuckets,
  };
}

function platformNotificationBrowserDescription(userAgent: string): string {
  if (!userAgent) {
    return "Unknown browser and device";
  }
  const browser = /EdgiOS\//.test(userAgent)
    ? "Microsoft Edge"
    : /CriOS\//.test(userAgent)
      ? "Google Chrome"
      : /FxiOS\//.test(userAgent)
        ? "Mozilla Firefox"
        : /OPiOS\//.test(userAgent)
          ? "Opera"
          : /Version\/.+Safari\//.test(userAgent)
            ? "Safari"
            : /Edg\//.test(userAgent)
              ? "Microsoft Edge"
              : /Chrome\//.test(userAgent)
                ? "Google Chrome"
                : /Firefox\//.test(userAgent)
                  ? "Mozilla Firefox"
                  : "Browser";
  const device = /iPhone/.test(userAgent)
    ? "iPhone"
    : /iPad/.test(userAgent)
      ? "iPad"
      : /Android/.test(userAgent)
        ? (/Mobile/.test(userAgent) ? "Android phone" : "Android device")
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Macintosh|Mac OS X/.test(userAgent)
            ? "Mac"
            : /Linux/.test(userAgent)
              ? "Linux"
              : "unknown device";
  return `${browser} on ${device}`;
}

function syncPlatformNotificationSubscriptionSearchPanel(
  form: HTMLFormElement,
  allowDisconnected = false,
): boolean {
  if (!form.isConnected && !allowDisconnected) {
    return false;
  }
  const searchButton = form.querySelector<HTMLButtonElement>("[data-notification-subscription-search]");
  if (searchButton) {
    const appId = form.elements.namedItem("notification_app_id");
    const organizationId = form.elements.namedItem("notification_organization_id");
    const hasScope = appId instanceof HTMLInputElement && Boolean(appId.value) &&
      organizationId instanceof HTMLInputElement && Boolean(organizationId.value);
    searchButton.disabled = !hasScope || platformNotificationSubscriptionSearchStatus === "searching";
    searchButton.textContent = platformNotificationSubscriptionSearchStatus === "searching"
      ? "Searching..."
      : "Search subscriptions";
  }
  const browserSubscriptionInput = form.elements.namedItem("browser_subscription_id");
  if (browserSubscriptionInput instanceof HTMLInputElement) {
    browserSubscriptionInput.value = platformNotificationTestBrowserSubscriptionId;
  }
  const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const templateSelect = form.elements.namedItem("template_id");
  if (submitButton && templateSelect instanceof HTMLSelectElement) {
    submitButton.disabled = !platformNotificationTestBrowserSubscriptionId || !templateSelect.value;
  }
  const resultsContainer = form.querySelector<HTMLElement>("[data-notification-subscription-results]");
  if (!resultsContainer) {
    return true;
  }
  resultsContainer.textContent = "";
  if (platformNotificationSubscriptionSearchMessage) {
    resultsContainer.append(
      createElement("p", (message) => {
        message.className = "section-muted organization-notification-test__lookup-message";
        message.textContent = platformNotificationSubscriptionSearchMessage;
      }),
    );
  }
  resultsContainer.append(
    ...platformNotificationSubscriptionSearchResults.map((result) => createElement("button", (button) => {
      button.type = "button";
      button.className = result.id === platformNotificationTestBrowserSubscriptionId
        ? "organization-notification-test__result organization-notification-test__result--selected"
        : "organization-notification-test__result";
      const owner = result.display_name || result.user_email || result.user_id || "Unlinked browser";
      const app = getPlatformAppById(result.app_id);
      const appLabel = app?.display_name || app?.app_key || result.app_id || "Unknown app";
      button.append(
        createElement("span", (heading) => {
          heading.className = "organization-notification-test__result-heading";
          heading.textContent = `${platformNotificationBrowserDescription(result.user_agent)}${result.is_preferred ? " · Favorite" : ""}`;
        }),
        createElement("span", (identity) => {
          identity.textContent = `${owner} · ${appLabel}`;
        }),
        createElement("span", (state) => {
          state.textContent = `${result.status || "unknown status"} · Permission ${result.permission || "unknown"} · ${result.last_seen_at ? `Last seen ${formatStamp(result.last_seen_at)}` : "Never seen"}`;
        }),
        createElement("span", (installation) => {
          installation.className = "organization-notification-test__result-mono";
          installation.textContent = `Installation ${result.browser_installation_id || "unknown"}`;
        }),
        createElement("span", (subscription) => {
          subscription.className = "organization-notification-test__result-mono";
          subscription.textContent = `Subscription ${result.id}`;
        }),
        createElement("span", (agent) => {
          agent.className = "organization-notification-test__result-agent";
          agent.textContent = result.user_agent ? `User agent: ${result.user_agent}` : "User agent unavailable";
        }),
      );
      button.addEventListener("click", () => {
        platformNotificationTestBrowserSubscriptionId = result.id;
        platformNotificationTestUserTarget = result.user_email || result.user_id || result.display_name;
        platformNotificationSubscriptionSearchMessage = `Selected ${result.id}.`;
        syncPlatformNotificationSubscriptionSearchPanel(form);
      });
    })),
  );
  return true;
}

function matchesPlatformNotificationSubscriptionSearch(
  result: PlatformNotificationBrowserSubscriptionSearchResult,
  field: PlatformNotificationSubscriptionSearchField,
  query: string,
): boolean {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) {
    return true;
  }
  const searchableValues: Record<Exclude<PlatformNotificationSubscriptionSearchField, "all">, string> = {
    id: result.id,
    user_id: result.user_id,
    email: result.user_email,
    display_name: `${result.display_name} ${result.user_agent}`,
  };
  if (field !== "all") {
    return searchableValues[field].toLocaleLowerCase().includes(normalizedQuery);
  }
  return [
    ...Object.values(searchableValues),
    result.browser_installation_id,
    result.user_agent,
  ].some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
}

async function searchPlatformNotificationBrowserSubscriptions(form: HTMLFormElement): Promise<void> {
  const app = getPlatformNotificationTestTargetApp(form);
  const scope = getPlatformNotificationAppScope(app, form);
  if (!scope) {
    platformNotificationSubscriptionSearchStatus = "error";
    platformNotificationSubscriptionSearchMessage = "Select a notification app before searching browser subscriptions.";
    if (!syncPlatformNotificationSubscriptionSearchPanel(form)) {
      render();
    }
    return;
  }
  if (!scope.organizationId) {
    platformNotificationSubscriptionSearchStatus = "error";
    platformNotificationSubscriptionSearchMessage = "Select an organization before searching browser subscriptions.";
    if (!syncPlatformNotificationSubscriptionSearchPanel(form)) {
      render();
    }
    return;
  }
  platformNotificationTargetAppId = scope.appId;
  platformNotificationTargetOrganizationId = scope.organizationId;

  platformNotificationTestProviderKey = normalizePlatformNotificationTestProviderKey(
    form.elements.namedItem("provider_key") instanceof HTMLSelectElement
      ? (form.elements.namedItem("provider_key") as HTMLSelectElement).value
      : platformNotificationTestProviderKey,
  );
  const testProvider = getPlatformNotificationTestProvider(platformNotificationTestProviderKey);
  if (!isPlatformNotificationBrowserPushProvider(testProvider)) {
    platformNotificationSubscriptionSearchStatus = "error";
    platformNotificationSubscriptionSearchMessage = "Subscription search is only available for browser push providers.";
    if (!syncPlatformNotificationSubscriptionSearchPanel(form)) {
      render();
    }
    return;
  }
  platformNotificationTestTargetType = normalizePlatformNotificationTargetTypeForProvider(
    form.elements.namedItem("target_type") instanceof HTMLSelectElement
      ? (form.elements.namedItem("target_type") as HTMLSelectElement).value
      : platformNotificationTestTargetType,
    testProvider,
  );
  platformNotificationSubscriptionSearchField = normalizePlatformNotificationSubscriptionSearchField(
    form.elements.namedItem("subscription_search_field") instanceof HTMLSelectElement
      ? (form.elements.namedItem("subscription_search_field") as HTMLSelectElement).value
      : platformNotificationSubscriptionSearchField,
  );
  platformNotificationSubscriptionSearchQuery = form.elements.namedItem("subscription_search_query") instanceof HTMLInputElement
    ? (form.elements.namedItem("subscription_search_query") as HTMLInputElement).value.trim()
    : platformNotificationSubscriptionSearchQuery;
  platformNotificationSubscriptionSearchStatus = "searching";
  platformNotificationSubscriptionSearchMessage = "Searching browser subscriptions...";
  platformNotificationSubscriptionSearchResults = [];
  platformNotificationTestBrowserSubscriptionId = "";
  if (!syncPlatformNotificationSubscriptionSearchPanel(form)) {
    render();
  }

  try {
    const response = await requestPlatformAction<unknown>(
      PLATFORM_NOTIFICATION_ACTIONS.browseBrowserSubscriptions,
      {
        body: {
          query: platformNotificationSubscriptionSearchQuery,
          field: platformNotificationSubscriptionSearchField === "display_name"
            ? "name"
            : platformNotificationSubscriptionSearchField,
          organization_id: scope.organizationId,
          statuses: ["active"],
          limit: 250,
          scan_limit: 5_000,
        },
      },
    );
    const matchingResults = normalizePlatformNotificationSubscriptionBrowseResponse(response).browser_subscriptions
      .filter((result) => matchesPlatformNotificationSubscriptionSearch(
        result,
        platformNotificationSubscriptionSearchField,
        platformNotificationSubscriptionSearchQuery,
      ));
    platformNotificationSubscriptionSearchResults = matchingResults;
    platformNotificationSubscriptionSearchStatus = "done";
    platformNotificationSubscriptionSearchMessage = platformNotificationSubscriptionSearchResults.length
      ? `Found ${matchingResults.length} active browser subscription(s) across this organization.`
      : "No active browser subscriptions in this organization matched this search.";
  } catch (error) {
    platformNotificationSubscriptionSearchStatus = "error";
    platformNotificationSubscriptionSearchMessage = formatPlatformManagementError(error, "Unable to search browser subscriptions.");
  } finally {
    if (!syncPlatformNotificationSubscriptionSearchPanel(form)) {
      render();
    }
  }
}

function clearPlatformNotificationSubscriptionBrowserState(message = "Load subscription stats or browse records for the selected app."): void {
  platformNotificationSubscriptionBrowseStatus = "idle";
  platformNotificationSubscriptionBrowseMessage = message;
  platformNotificationSubscriptionBrowseResults = [];
  platformNotificationSubscriptionBrowseStats = null;
  platformNotificationSubscriptionBrowseOffset = 0;
  platformNotificationSubscriptionBrowseNextOffset = null;
  platformNotificationSubscriptionBrowseTotalRecords = 0;
  platformNotificationSubscriptionBrowseMatchingRecords = 0;
  platformNotificationSubscriptionBrowseMatchingExact = true;
  platformNotificationSubscriptionBrowseScanTruncated = false;
}

function readPlatformNotificationSubscriptionBrowseFilters(form: HTMLFormElement): PlatformNotificationSubscriptionBrowseFilters {
  const readValue = (name: string) => {
    const control = form.elements.namedItem(name);
    return control instanceof HTMLInputElement || control instanceof HTMLSelectElement
      ? control.value.trim()
      : "";
  };
  return {
    query: readValue("subscription_browse_query"),
    field: normalizePlatformNotificationSubscriptionBrowseField(readValue("subscription_browse_field")),
    namePrefix: readValue("subscription_browse_name_prefix"),
    status: readValue("subscription_browse_status"),
    permission: readValue("subscription_browse_permission"),
    persistent: normalizePlatformNotificationSubscriptionBooleanFilter(readValue("subscription_browse_persistent")),
    hasEndpoint: normalizePlatformNotificationSubscriptionBooleanFilter(readValue("subscription_browse_has_endpoint")),
    dateField: normalizePlatformNotificationSubscriptionDateField(readValue("subscription_browse_date_field")),
    datePreset: normalizePlatformNotificationSubscriptionDatePreset(readValue("subscription_browse_date_preset")),
    dateStart: readValue("subscription_browse_date_start"),
    dateEnd: readValue("subscription_browse_date_end"),
    bucket: normalizePlatformNotificationSubscriptionDateBucket(readValue("subscription_browse_bucket")),
    limit: Math.max(1, Math.min(250, asPositiveIntegerValue(readValue("subscription_browse_limit"), platformNotificationSubscriptionBrowseFilters.limit))),
    scanLimit: Math.max(250, Math.min(5000, asPositiveIntegerValue(readValue("subscription_browse_scan_limit"), platformNotificationSubscriptionBrowseFilters.scanLimit))),
  };
}

function localDatetimeValueToIso(value: string): string | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : undefined;
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfLocalWeek(date: Date): Date {
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const start = startOfLocalDay(date);
  start.setDate(start.getDate() + mondayOffset);
  return start;
}

function resolvePlatformNotificationBrowseDateRange(
  filters: PlatformNotificationSubscriptionBrowseFilters,
): { date_start?: string; date_end?: string } {
  const now = new Date();
  if (filters.datePreset === "all") {
    return {};
  }
  if (filters.datePreset === "custom") {
    return {
      date_start: localDatetimeValueToIso(filters.dateStart),
      date_end: localDatetimeValueToIso(filters.dateEnd),
    };
  }
  if (filters.datePreset === "last_hour") {
    return {
      date_start: new Date(now.getTime() - 60 * 60 * 1000).toISOString(),
      date_end: now.toISOString(),
    };
  }
  if (filters.datePreset === "today") {
    const start = startOfLocalDay(now);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { date_start: start.toISOString(), date_end: end.toISOString() };
  }
  if (filters.datePreset === "this_week") {
    const start = startOfLocalWeek(now);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { date_start: start.toISOString(), date_end: end.toISOString() };
  }
  const days = filters.datePreset === "last_7_days" ? 7 : 1;
  return {
    date_start: new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString(),
    date_end: now.toISOString(),
  };
}

function setPlatformNotificationDirectusFilter(
  query: Record<string, unknown>,
  path: string[],
  operator: string,
  value: unknown,
): void {
  query[`filter[${path.join("][")}][${operator}]`] = value;
}

function platformNotificationSubscriptionDirectusSearchPath(
  field: PlatformNotificationSubscriptionBrowseField,
): string[] | null {
  if (field === "id") {
    return ["id"];
  }
  if (field === "browser_installation_id") {
    return ["browser_installation_id"];
  }
  if (field === "user_id") {
    return ["user_id"];
  }
  if (field === "email") {
    return ["user_email"];
  }
  if (field === "display_name") {
    return null;
  }
  if (field === "source") {
    return ["source"];
  }
  return null;
}

function matchesPlatformNotificationSubscriptionBrowseSearch(
  result: PlatformNotificationBrowserSubscriptionBrowseResult,
  filters: PlatformNotificationSubscriptionBrowseFilters,
): boolean {
  if (filters.persistent !== "any" && result.persistent !== (filters.persistent === "yes")) {
    return false;
  }
  const query = filters.query.trim().toLocaleLowerCase();
  if (!query) {
    return !filters.namePrefix || result.display_name.toLocaleLowerCase().startsWith(filters.namePrefix.toLocaleLowerCase());
  }
  const values: Record<Exclude<PlatformNotificationSubscriptionBrowseField, "all">, string> = {
    id: result.id,
    browser_installation_id: result.browser_installation_id,
    user_id: result.user_id,
    email: result.user_email,
    display_name: `${result.display_name} ${result.user_agent}`,
    source: result.source,
  };
  if (filters.field !== "all") {
    return values[filters.field].toLocaleLowerCase().includes(query);
  }
  return [...Object.values(values), result.user_agent].some((value) => value.toLocaleLowerCase().includes(query));
}

function platformNotificationSubscriptionDirectusSort(filters: PlatformNotificationSubscriptionBrowseFilters): string {
  if (filters.dateField === "date_created") {
    return "-date_created,-last_seen_at,-date_updated";
  }
  if (filters.dateField === "date_updated") {
    return "-date_updated,-last_seen_at,-date_created";
  }
  if (filters.dateField === "expiration_time") {
    return "-expiration_time,-last_seen_at,-date_updated";
  }
  return "-last_seen_at,-date_updated,-date_created";
}

function buildPlatformNotificationSubscriptionDirectusQuery(
  scope: { organizationId: string; appId: string },
  filters: PlatformNotificationSubscriptionBrowseFilters,
  limit: number,
  offset: number,
): Record<string, unknown> {
  const dateRange = resolvePlatformNotificationBrowseDateRange(filters);
  const query: Record<string, unknown> = {
    fields: PLATFORM_NOTIFICATION_BROWSER_SUBSCRIPTION_DIRECTUS_FIELDS,
    sort: platformNotificationSubscriptionDirectusSort(filters),
    limit,
    offset,
    meta: "filter_count,total_count",
  };

  setPlatformNotificationDirectusFilter(query, ["organization_id"], "_eq", scope.organizationId);
  setPlatformNotificationDirectusFilter(query, ["app_id"], "_eq", scope.appId);
  if (filters.status) {
    setPlatformNotificationDirectusFilter(query, ["status"], "_eq", filters.status);
  }
  if (filters.permission) {
    setPlatformNotificationDirectusFilter(query, ["permission"], "_eq", filters.permission);
  }
  if (filters.hasEndpoint === "yes") {
    setPlatformNotificationDirectusFilter(query, ["endpoint_hash"], "_nnull", true);
  } else if (filters.hasEndpoint === "no") {
    setPlatformNotificationDirectusFilter(query, ["endpoint_hash"], "_null", true);
  }
  if (dateRange.date_start) {
    setPlatformNotificationDirectusFilter(query, [filters.dateField], "_gte", dateRange.date_start);
  }
  if (dateRange.date_end) {
    setPlatformNotificationDirectusFilter(query, [filters.dateField], "_lt", dateRange.date_end);
  }

  if (filters.query) {
    const searchPath = platformNotificationSubscriptionDirectusSearchPath(filters.field);
    if (searchPath) {
      setPlatformNotificationDirectusFilter(query, searchPath, "_icontains", filters.query);
    }
  }

  return stripEmptyPlatformValues(query);
}

async function loadPlatformNotificationSubscriptionBrowser(
  form: HTMLFormElement,
  offset = 0,
): Promise<void> {
  if (platformNotificationSubscriptionBrowseStatus === "loading") {
    return;
  }
  const app = getPlatformNotificationTestTargetApp(form);
  const scope = getPlatformNotificationAppScope(app, form);
  if (!scope?.organizationId) {
    platformNotificationSubscriptionBrowseStatus = "error";
    platformNotificationSubscriptionBrowseMessage = "Select an app with organization context before loading browser subscriptions.";
    render();
    return;
  }

  const filters = readPlatformNotificationSubscriptionBrowseFilters(form);
  platformNotificationSubscriptionBrowseFilters = filters;
  platformNotificationTargetAppId = scope.appId;
  platformNotificationTargetOrganizationId = scope.organizationId;
  platformNotificationSubscriptionBrowseOffset = offset;
  platformNotificationSubscriptionBrowseNextOffset = null;
  platformNotificationSubscriptionBrowseResults = [];
  platformNotificationSubscriptionBrowseStats = null;
  platformNotificationSubscriptionBrowseTotalRecords = 0;
  platformNotificationSubscriptionBrowseMatchingRecords = 0;
  platformNotificationSubscriptionBrowseMatchingExact = true;
  platformNotificationSubscriptionBrowseScanTruncated = false;
  platformNotificationSubscriptionBrowseStatus = "loading";
  platformNotificationSubscriptionBrowseMessage = "Loading browser subscription stats and records...";
  render();

  try {
    const requiresClientSearch = filters.field === "all" || filters.field === "display_name" || filters.persistent !== "any";
    const directusFilters = requiresClientSearch ? { ...filters, query: "", namePrefix: "" } : filters;
    const directusBrowseLimit = requiresClientSearch ? filters.scanLimit : filters.limit;
    const directusBrowseOffset = requiresClientSearch ? 0 : offset;
    const [statsPayload, browsePayload] = await Promise.all([
      requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readBrowserSubscriptions, {
        query: buildPlatformNotificationSubscriptionDirectusQuery(scope, directusFilters, filters.scanLimit, 0),
      }),
      requestPlatformAction<PlatformDirectusListResponse>(PLATFORM_DIRECTUS_ACTIONS.readBrowserSubscriptions, {
        query: buildPlatformNotificationSubscriptionDirectusQuery(scope, directusFilters, directusBrowseLimit, directusBrowseOffset),
      }),
    ]);
    const browseRaw = platformDirectusArray(browsePayload);
    const statsRaw = platformDirectusArray(statsPayload);
    const normalizedBrowseResults = browseRaw
      .map(normalizePlatformNotificationBrowserSubscriptionBrowseResult)
      .filter((entry): entry is PlatformNotificationBrowserSubscriptionBrowseResult => Boolean(entry));
    const normalizedStatsResults = statsRaw
      .map(normalizePlatformNotificationBrowserSubscriptionBrowseResult)
      .filter((entry): entry is PlatformNotificationBrowserSubscriptionBrowseResult => Boolean(entry));
    const statsResults = requiresClientSearch
      ? normalizedStatsResults.filter((entry) => matchesPlatformNotificationSubscriptionBrowseSearch(entry, filters))
      : normalizedStatsResults;
    const browseMatches = requiresClientSearch
      ? normalizedBrowseResults.filter((entry) => matchesPlatformNotificationSubscriptionBrowseSearch(entry, filters))
      : normalizedBrowseResults;
    const browseResults = requiresClientSearch ? browseMatches.slice(offset, offset + filters.limit) : browseMatches;
    const browseMeta = platformDirectusMeta(browsePayload);
    const matchingRecords = requiresClientSearch
      ? browseMatches.length
      : platformDirectusMetaNumber(browsePayload, ["filter_count", "total_count"], offset + browseResults.length);
    const totalRecords = platformDirectusMetaNumber(browsePayload, ["total_count", "filter_count"], matchingRecords);
    const matchingExact = requiresClientSearch || "filter_count" in browseMeta || "total_count" in browseMeta;
    const nextOffset = offset + browseResults.length < matchingRecords || (!matchingExact && browseResults.length >= filters.limit)
      ? offset + browseResults.length
      : null;

    platformNotificationSubscriptionBrowseStats = buildPlatformNotificationSubscriptionStatsFromRecords(
      statsResults,
      matchingRecords,
      filters,
    );
    platformNotificationSubscriptionBrowseResults = browseResults;
    platformNotificationSubscriptionBrowseOffset = offset;
    platformNotificationSubscriptionBrowseNextOffset = nextOffset;
    platformNotificationSubscriptionBrowseTotalRecords = totalRecords;
    platformNotificationSubscriptionBrowseMatchingRecords = matchingRecords;
    platformNotificationSubscriptionBrowseMatchingExact = matchingExact;
    platformNotificationSubscriptionBrowseScanTruncated = Boolean(platformNotificationSubscriptionBrowseStats.scan_truncated);
    platformNotificationSubscriptionBrowseStatus = "done";
    platformNotificationSubscriptionBrowseMessage = browseResults.length
      ? `Showing ${browseResults.length} of ${matchingExact ? matchingRecords : `${matchingRecords}+`} matching subscription(s).`
      : "No browser subscriptions matched the selected filters.";
  } catch (error) {
    platformNotificationSubscriptionBrowseStatus = "error";
    platformNotificationSubscriptionBrowseMessage = formatPlatformManagementError(error, "Unable to load browser subscription data.");
  } finally {
    render();
  }
}

function normalizePlatformNotificationTestTargetType(value: unknown): PlatformNotificationTestTargetType {
  const normalized = asString(value, "").trim();
  if (normalized === "browser_subscription" || normalized === "user" || normalized === "email") {
    return normalized;
  }
  return "current_browser";
}

function normalizePlatformNotificationTestProviderKey(value: unknown): PlatformNotificationTestProviderKey {
  const normalized = asString(value, "").trim();
  const provider = PLATFORM_NOTIFICATION_TEST_PROVIDERS.find((entry) => entry.key === normalized);
  return provider?.key ?? DEFAULT_PLATFORM_NOTIFICATION_TEST_PROVIDER_KEY;
}

function getPlatformNotificationTestProvider(
  providerKey: PlatformNotificationTestProviderKey = platformNotificationTestProviderKey,
): PlatformNotificationTestProvider {
  return PLATFORM_NOTIFICATION_TEST_PROVIDERS.find((provider) => provider.key === providerKey) ??
    PLATFORM_NOTIFICATION_TEST_PROVIDERS[0];
}

function getPlatformNotificationTargetTypeLabel(targetType: PlatformNotificationTestTargetType): string {
  if (targetType === "current_browser") {
    return "This browser";
  }
  if (targetType === "browser_subscription") {
    return "Browser subscription";
  }
  if (targetType === "user") {
    return "User's configured devices";
  }
  return "Email address";
}

function normalizePlatformNotificationTargetTypeForProvider(
  value: unknown,
  provider: PlatformNotificationTestProvider,
): PlatformNotificationTestTargetType {
  const normalized = normalizePlatformNotificationTestTargetType(value);
  return provider.targetTypes.includes(normalized) ? normalized : provider.targetTypes[0];
}

function isPlatformNotificationBrowserPushProvider(provider: PlatformNotificationTestProvider): boolean {
  return provider.channel === "browser_push";
}

function isPlatformNotificationEmailTest(targetType: PlatformNotificationTestTargetType): boolean {
  return targetType === "email";
}

function isPlatformNotificationEmailProvider(provider: PlatformNotificationTestProvider): boolean {
  return provider.channel === "email";
}

function isPlatformNotificationTemplateProvider(provider: PlatformNotificationTestProvider): boolean {
  return provider.channel === "browser_push" || provider.channel === "email";
}

function getPlatformNotificationProviderTemplateLabel(provider: PlatformNotificationTestProvider): string {
  if (provider.channel === "browser_push") {
    return "Browser push template";
  }
  if (provider.channel === "email") {
    return "Email template";
  }
  return "Notification template";
}

function getPlatformNotificationProviderTemplateEmptyLabel(provider: PlatformNotificationTestProvider): string {
  if (provider.channel === "browser_push") {
    return "No browser push templates";
  }
  if (provider.channel === "email") {
    return "No email templates";
  }
  return "No templates";
}

function platformNotificationTemplateSupportsProvider(
  template: PlatformNotificationTemplateRecord,
  provider: PlatformNotificationTestProvider,
): boolean {
  return template.channels_json
    .map((channel) => channel.trim().toLowerCase())
    .includes(provider.channel);
}

function platformNotificationTemplateRequiredParameterSpecs(
  value: unknown[] | Record<string, unknown>,
): Array<{ key: string; definition: unknown }> {
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        const record = asRecord(entry);
        if (record) {
          return {
            key: asString(record.key, asString(record.name, asString(record.parameter, asString(record.field, asString(record.id))))),
            definition: entry,
          };
        }
        return { key: asString(entry), definition: entry };
      })
      .filter((entry) => Boolean(entry.key));
  }
  return Object.entries(value)
    .map(([key, definition]) => ({ key: key.trim(), definition }))
    .filter((entry) => Boolean(entry.key));
}

function platformNotificationTemplateRequiredParameterKeys(
  value: unknown[] | Record<string, unknown>,
): string[] {
  return dedupePreserveOrder(platformNotificationTemplateRequiredParameterSpecs(value).map((entry) => entry.key));
}

function getPlatformNotificationParameterDefinitionDefault(
  key: string,
  definition: unknown,
  defaults: Record<string, unknown>,
): unknown {
  const record = asRecord(definition);
  if (record) {
    for (const field of ["sample", "example", "default", "value"]) {
      if (Object.prototype.hasOwnProperty.call(record, field)) {
        return record[field];
      }
    }
    const type = asString(record.type).toLowerCase();
    if (type === "boolean") return false;
    if (type === "number" || type === "integer") return 0;
    if (type === "array") return [];
    if (type === "object") return {};
  }
  const normalizedKey = key.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(defaults, key)) {
    return defaults[key];
  }
  if (normalizedKey.includes("date") || normalizedKey.endsWith("_at") || normalizedKey.endsWith("time")) {
    return nowStamp();
  }
  if (normalizedKey.startsWith("is_") || normalizedKey.startsWith("has_") || normalizedKey === "test") {
    return false;
  }
  return "";
}

function getPlatformNotificationTestBaseParameterDefaults(
  app: PlatformApp | null,
  provider: PlatformNotificationTestProvider,
  targetType: PlatformNotificationTestTargetType,
  scope: { organizationId: string; appId: string } | null,
): Record<string, unknown> {
  return {
    subject: platformNotificationTestSubject,
    title: platformNotificationTestSubject,
    body: platformNotificationTestBody,
    message: platformNotificationTestBody,
    test: true,
    provider_key: provider.key,
    provider_label: provider.label,
    channel: provider.channel,
    organization_id: scope?.organizationId || "",
    app_id: scope?.appId || app?.id || "",
    app_key: app?.app_key || "",
    realm: app?.keycloak_realm || "",
    target_type: targetType,
    sent_from_url: window.location.href,
    requested_at: nowStamp(),
    operation_id: "test-operation-id",
    operation_type: "notification-test",
    step_key: "test",
    step_label: "Notification test",
    status: "succeeded",
  };
}

function buildPlatformNotificationTestParametersJson(
  template: PlatformNotificationTemplateRecord,
  app: PlatformApp | null,
  provider: PlatformNotificationTestProvider,
  targetType: PlatformNotificationTestTargetType,
  scope: { organizationId: string; appId: string } | null,
): string {
  const defaults = getPlatformNotificationTestBaseParameterDefaults(app, provider, targetType, scope);
  const parameters: Record<string, unknown> = { ...template.sample_parameters_json };
  for (const spec of platformNotificationTemplateRequiredParameterSpecs(template.required_parameters_json)) {
    if (!Object.prototype.hasOwnProperty.call(parameters, spec.key)) {
      parameters[spec.key] = getPlatformNotificationParameterDefinitionDefault(spec.key, spec.definition, defaults);
    }
  }
  return formatJsonForForm(parameters);
}

function parsePlatformNotificationTestParametersJson(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed) as unknown;
  } catch {
    throw new Error("Template parameters must be valid JSON.");
  }
  const record = asRecord(parsed);
  if (!record) {
    throw new Error("Template parameters must be a JSON object.");
  }
  return record;
}

function parsePlatformNotificationTestPresentationJson(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed) as unknown;
  } catch {
    throw new Error("Notification presentation must be valid JSON.");
  }
  const record = asRecord(parsed);
  if (!record) throw new Error("Notification presentation must be a JSON object.");

  const allowedKeys = new Set(["url", "icon_url", "image_url", "image_alt", "tone", "actions"]);
  const unsupportedKey = Object.keys(record).find((key) => !allowedKeys.has(key));
  if (unsupportedKey) {
    throw new Error(`Notification presentation does not support "${unsupportedKey}".`);
  }

  const parseUrl = (
    value: unknown,
    label: string,
    sameOrigin: boolean,
  ): string | undefined => {
    if (value === undefined || value === null || value === "") return undefined;
    if (typeof value !== "string") throw new Error(`${label} must be a URL string.`);
    const candidate = value.trim();
    if (!candidate) return undefined;
    if (candidate.length > 2048) throw new Error(`${label} must be 2,048 characters or fewer.`);
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(candidate, window.location.origin);
    } catch {
      throw new Error(`${label} must be a valid URL.`);
    }
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      throw new Error(`${label} must use HTTP or HTTPS.`);
    }
    if (sameOrigin && parsedUrl.origin !== window.location.origin) {
      throw new Error(`${label} must point to this app's origin.`);
    }
    return candidate;
  };

  const url = parseUrl(record.url, "Notification click URL", true);
  const iconUrl = parseUrl(record.icon_url, "Notification icon URL", false);
  const imageUrl = parseUrl(record.image_url, "Notification image URL", false);
  const tone = typeof record.tone === "string" ? record.tone.trim() : "";
  if (tone && !["neutral", "info", "success", "warning", "error"].includes(tone)) {
    throw new Error("Notification tone must be neutral, info, success, warning, or error.");
  }
  if (record.tone !== undefined && typeof record.tone !== "string") {
    throw new Error("Notification tone must be a string.");
  }
  if (record.image_alt !== undefined && typeof record.image_alt !== "string") {
    throw new Error("Notification image alt text must be a string.");
  }
  const imageAlt = typeof record.image_alt === "string" ? record.image_alt.trim() : "";
  if (imageAlt.length > 200) {
    throw new Error("Notification image alt text must be 200 characters or fewer.");
  }

  if (record.actions !== undefined && !Array.isArray(record.actions)) {
    throw new Error("Notification actions must be an array.");
  }
  const rawActions = Array.isArray(record.actions) ? record.actions : [];
  if (rawActions.length > 3) {
    throw new Error("Notification presentation supports at most three actions.");
  }
  const actionIds = new Set<string>();
  const actions = rawActions.map((candidate, index) => {
    const action = asRecord(candidate);
    if (!action) throw new Error(`Action ${index + 1} must be a JSON object.`);
    const unsupportedActionKey = Object.keys(action).find((key) => !["id", "label", "url", "icon_url"].includes(key));
    if (unsupportedActionKey) {
      throw new Error(`Action ${index + 1} does not support "${unsupportedActionKey}".`);
    }
    if (typeof action.id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(action.id.trim())) {
      throw new Error(`Action ${index + 1} ID must be 1-64 letters, numbers, dots, underscores, or hyphens.`);
    }
    const id = action.id.trim();
    if (actionIds.has(id)) throw new Error(`Notification action ID "${id}" is duplicated.`);
    actionIds.add(id);
    if (typeof action.label !== "string" || !action.label.trim()) {
      throw new Error(`Action ${index + 1} requires a label.`);
    }
    const label = action.label.trim();
    if (label.length > 80) throw new Error(`Action ${index + 1} label must be 80 characters or fewer.`);
    const actionUrl = parseUrl(action.url, `Action ${index + 1} URL`, true);
    const iconUrl = parseUrl(action.icon_url, `Action ${index + 1} icon URL`, false);
    return {
      id,
      label,
      ...(actionUrl ? { url: actionUrl } : {}),
      ...(iconUrl ? { icon_url: iconUrl } : {}),
    };
  });

  return {
    ...(url ? { url } : {}),
    ...(iconUrl ? { icon_url: iconUrl } : {}),
    ...(imageUrl ? { image_url: imageUrl } : {}),
    ...(imageAlt ? { image_alt: imageAlt } : {}),
    ...(tone ? { tone } : {}),
    ...(actions.length ? { actions } : {}),
  };
}

function getPlatformNotificationTestTemplateOptions(
  provider: PlatformNotificationTestProvider,
): PlatformNotificationTemplateRecord[] {
  return platformNotificationTemplates.filter((template) =>
    platformNotificationTemplateSupportsProvider(template, provider)
  );
}

function findPlatformNotificationTestTemplate(
  value: string,
  provider: PlatformNotificationTestProvider,
): PlatformNotificationTemplateRecord | null {
  const normalized = value.trim();
  if (!normalized) {
    return null;
  }
  return getPlatformNotificationTestTemplateOptions(provider).find((template) =>
    template.id === normalized || template.notification_key === normalized
  ) ?? null;
}

function getPlatformNotificationTestTemplateSelectValue(template: PlatformNotificationTemplateRecord): string {
  return template.id || template.notification_key;
}

function getPlatformNotificationTestTemplateLabel(template: PlatformNotificationTemplateRecord): string {
  const locale = template.locale ? ` (${template.locale})` : "";
  const status = template.status === "archived" ? " - archived" : "";
  return `${template.name || template.notification_key}${locale} - ${template.notification_key}${status}`;
}

function ensurePlatformNotificationTestTemplateSelection(
  provider: PlatformNotificationTestProvider,
): PlatformNotificationTemplateRecord | null {
  if (!isPlatformNotificationTemplateProvider(provider)) {
    return null;
  }
  const existing = findPlatformNotificationTestTemplate(platformNotificationTestTemplateId, provider);
  if (existing) {
    return existing;
  }
  const options = getPlatformNotificationTestTemplateOptions(provider);
  const providerDefault = options.find((template) => template.notification_key === provider.notificationKey);
  const firstAvailable = providerDefault ??
    options.find((template) => template.status !== "archived") ??
    options[0] ??
    null;
  platformNotificationTestTemplateId = firstAvailable ? getPlatformNotificationTestTemplateSelectValue(firstAvailable) : "";
  return firstAvailable;
}

function seedPlatformNotificationTestParametersForTemplate(
  template: PlatformNotificationTemplateRecord | null,
  app: PlatformApp | null,
  provider: PlatformNotificationTestProvider,
  targetType: PlatformNotificationTestTargetType,
  scope: { organizationId: string; appId: string } | null,
): void {
  platformNotificationTestParametersJson = template
    ? buildPlatformNotificationTestParametersJson(template, app, provider, targetType, scope)
    : "";
}

function createPlatformNotificationTestRecipient(
  targetType: PlatformNotificationTestTargetType,
  subscriptionId: string,
  userTarget: string,
  emailTarget: string,
  context: PlatformBrowserNotificationContext | null,
): Record<string, unknown> {
  if (isPlatformNotificationEmailTest(targetType)) {
    const address = emailTarget.trim();
    if (!address) {
      throw new Error("Enter an email address before sending the test.");
    }
    return {
      type: "email",
      address,
      channels: ["email"],
      data: {
        notification_test_target_type: targetType,
      },
    };
  }

  if (targetType === "user") {
    const address = emailTarget.trim().toLocaleLowerCase();
    if (!address) {
      throw new Error("Enter the user's email address before sending the test.");
    }
    return {
      type: "user",
      address,
      channels: ["browser_push"],
      data: {
        user_email: address,
        notification_test_target_type: targetType,
      },
    };
  }

  if (targetType !== "current_browser") {
    if (!subscriptionId) {
      throw new Error("Search for and select a browser subscription before sending the test.");
    }
    return {
      type: "browser_subscription",
      id: subscriptionId,
      channels: ["browser_push"],
      data: {
        notification_test_target_type: targetType,
        lookup_target: userTarget || undefined,
      },
    };
  }

  if (!context?.browser_push.available || !context.browser_push.subscription_id) {
    throw new Error("This browser does not have an active browser push subscription.");
  }
  return {
    type: "browser_subscription",
    id: context.browser_push.subscription_id,
    channels: ["browser_push"],
    data: {
      browser_installation_id: context.browser_push.browser_installation_id,
      notification_context_id: context.context_id,
      notification_thread_id: context.thread_id,
      notification_test_target_type: targetType,
    },
  };
}

async function refreshPlatformNotificationTestContext(): Promise<void> {
  if (platformNotificationTestStatus === "checking" || platformNotificationTestStatus === "sending") {
    return;
  }
  const app = getPlatformNotificationTestTargetApp();
  if (!app) {
    platformNotificationTestStatus = "unavailable";
    platformNotificationTestContext = null;
    platformNotificationTestMessage = "Load or create a platform app before testing notifications.";
    render();
    return;
  }

  platformNotificationTestStatus = "checking";
  platformNotificationTestMessage = `Checking browser push registration for ${getPlatformNotificationTestTargetLabel(app)}...`;
  render();

  try {
    const context = await resolvePlatformBrowserNotificationContext(app, "update");
    platformNotificationTestContext = context;
    if (context.browser_push.available && context.browser_push.subscription_id) {
      platformNotificationTestStatus = "ready";
      platformNotificationTestMessage =
        `Ready to send to this browser subscription for ${getPlatformNotificationTestTargetLabel(app)}.`;
      return;
    }
    platformNotificationTestStatus = "unavailable";
    platformNotificationTestMessage = getPlatformNotificationTestUnavailableMessage(context, app);
  } catch (error) {
    platformNotificationTestStatus = "error";
    platformNotificationTestContext = null;
    platformNotificationTestMessage = formatPlatformManagementError(
      error,
      "Unable to check browser notification registration.",
    );
  } finally {
    render();
  }
}

async function sendPlatformNotificationTest(form: HTMLFormElement): Promise<void> {
  if (platformNotificationTestStatus === "checking" || platformNotificationTestStatus === "sending") {
    return;
  }
  const app = getPlatformNotificationTestTargetApp(form);
  const scope = getPlatformNotificationAppScope(app, form);
  if (!app) {
    platformNotificationTestStatus = "unavailable";
    platformNotificationTestContext = null;
    platformNotificationTestMessage = "Load or create a platform app before testing notifications.";
    render();
    return;
  }
  if (!scope?.organizationId) {
    platformNotificationTestStatus = "unavailable";
    platformNotificationTestContext = null;
    platformNotificationTestMessage = "Selected app is missing app id or organization context.";
    render();
    return;
  }
  platformNotificationTargetAppId = scope.appId;
  platformNotificationTargetOrganizationId = scope.organizationId;

  const formData = new FormData(form);
  platformNotificationTestSubject =
    asString(formData.get("subject"), platformNotificationTestSubject) || platformNotificationTestSubject;
  platformNotificationTestBody =
    asString(formData.get("body"), platformNotificationTestBody) || platformNotificationTestBody;
  platformNotificationTestProviderKey = normalizePlatformNotificationTestProviderKey(formData.get("provider_key"));
  const testProvider = getPlatformNotificationTestProvider(platformNotificationTestProviderKey);
  platformNotificationTestTargetType = normalizePlatformNotificationTargetTypeForProvider(
    formData.get("target_type"),
    testProvider,
  );
  let selectedTestTemplate: PlatformNotificationTemplateRecord | null = null;
  let testParameters: Record<string, unknown> | null = null;
  let testPresentation: Record<string, unknown> | undefined;
  if (isPlatformNotificationTemplateProvider(testProvider)) {
    platformNotificationTestTemplateId = asString(formData.get("template_id"), platformNotificationTestTemplateId);
    selectedTestTemplate = findPlatformNotificationTestTemplate(platformNotificationTestTemplateId, testProvider) ??
      ensurePlatformNotificationTestTemplateSelection(testProvider);
    const rawParametersJson = formData.get("parameters_json");
    platformNotificationTestParametersJson = typeof rawParametersJson === "string"
      ? rawParametersJson
      : platformNotificationTestParametersJson;
    if (!selectedTestTemplate) {
      platformNotificationTestStatus = "error";
      platformNotificationTestMessage = `Load and select a ${getPlatformNotificationProviderTemplateLabel(testProvider).toLowerCase()} before sending the test.`;
      render();
      return;
    }
    try {
      testParameters = parsePlatformNotificationTestParametersJson(platformNotificationTestParametersJson);
    } catch (error) {
      platformNotificationTestStatus = "error";
      platformNotificationTestMessage = error instanceof Error ? error.message : "Template parameters must be valid JSON.";
      render();
      return;
    }
  }
  if (testProvider.channel === "browser_push") {
    const rawPresentationJson = formData.get("presentation_json");
    platformNotificationTestPresentationJson = typeof rawPresentationJson === "string"
      ? rawPresentationJson
      : platformNotificationTestPresentationJson;
    try {
      testPresentation = parsePlatformNotificationTestPresentationJson(platformNotificationTestPresentationJson);
    } catch (error) {
      platformNotificationTestStatus = "error";
      platformNotificationTestMessage = error instanceof Error ? error.message : "Notification presentation must be valid JSON.";
      render();
      return;
    }
  }
  platformNotificationTestBrowserSubscriptionId = asString(formData.get("browser_subscription_id"), platformNotificationTestBrowserSubscriptionId);
  platformNotificationTestEmailTarget = asString(formData.get("email_target"), platformNotificationTestEmailTarget);
  platformNotificationSubscriptionSearchField = normalizePlatformNotificationSubscriptionSearchField(formData.get("subscription_search_field"));
  platformNotificationSubscriptionSearchQuery = asString(formData.get("subscription_search_query"), platformNotificationSubscriptionSearchQuery);
  platformNotificationTestUserTarget = platformNotificationTestTargetType === "user"
    ? platformNotificationSubscriptionSearchQuery
    : platformNotificationTestUserTarget;
  platformNotificationTestStatus = "sending";
  platformNotificationTestRequestId = "";
  platformNotificationTestCorrelationId = "";
  platformNotificationTestMessage = platformNotificationTestTargetType === "current_browser"
    ? `Checking browser push registration for ${getPlatformNotificationTestTargetLabel(app)}...`
    : isPlatformNotificationEmailTest(platformNotificationTestTargetType)
      ? "Preparing email test target..."
      : `Preparing ${testProvider.label} test target...`;
  render();

  try {
    const context = isPlatformNotificationBrowserPushProvider(testProvider) && platformNotificationTestTargetType === "current_browser"
      ? await resolvePlatformBrowserNotificationContext(app, "update", true)
      : platformNotificationTestContext;
    if (isPlatformNotificationBrowserPushProvider(testProvider) && platformNotificationTestTargetType === "current_browser") {
      platformNotificationTestContext = context;
    }
    const recipient = createPlatformNotificationTestRecipient(
      platformNotificationTestTargetType,
      platformNotificationTestBrowserSubscriptionId,
      platformNotificationTestUserTarget,
      platformNotificationTestEmailTarget,
      context,
    );
    if (
      isPlatformNotificationBrowserPushProvider(testProvider) &&
      platformNotificationTestTargetType === "current_browser" &&
      (!context?.browser_push.available || !context.browser_push.subscription_id)
    ) {
      platformNotificationTestStatus = "unavailable";
      platformNotificationTestMessage = context
        ? getPlatformNotificationTestUnavailableMessage(context, app)
        : "This browser does not have an active browser push subscription.";
      return;
    }
    const actorUser = context?.user ?? readPlatformNotificationUserHint();

    const correlationId = `internal-notification-test:${createUuid()}`;
    const testChannel = testProvider.channel;
    const notificationPreferences = resolveNotificationPreferences();
    const notificationRequestPreferences = notificationTestRequestPreferences(
      notificationPreferences,
      platformNotificationTestTargetType,
    );
    const notificationKey = selectedTestTemplate?.notification_key || testProvider.notificationKey;
    const requestedAt = nowStamp();
    const browserPushParameters = {
      subject: platformNotificationTestSubject,
      body: platformNotificationTestBody,
      test: true,
      provider_key: testProvider.key,
      provider_label: testProvider.label,
      channel: testChannel,
      app_key: app.app_key,
      realm: app.keycloak_realm,
      target_type: platformNotificationTestTargetType,
      sent_from_url: window.location.href,
      requested_at: requestedAt,
    };
    platformNotificationTestCorrelationId = correlationId;
    platformNotificationTestMessage = `Queueing ${testProvider.label} test notification...`;
    render();

    const notificationPayload = stripEmptyPlatformValues({
            event_key: testProvider.eventKey,
            source: "internal-application-mfe",
            severity: "info",
            priority: "normal",
            organization_id: scope.organizationId,
            app_id: scope.appId,
            actor_user_id: actorUser.user_id || undefined,
            browser_installation_id: context?.browser_push.browser_installation_id || undefined,
            notification_key: notificationKey,
            presentation: testPresentation,
            provider_key: testProvider.key,
            channels: [testChannel],
            notification_preferences: notificationRequestPreferences,
            recipients: [recipient],
            parameters: testParameters ?? browserPushParameters,
            data: {
              test: true,
              provider_key: testProvider.key,
              provider_label: testProvider.label,
              channel: testChannel,
              notification_key: notificationKey,
              notification_template_id: selectedTestTemplate?.id || undefined,
              app_key: app.app_key,
              realm: app.keycloak_realm,
              target_type: platformNotificationTestTargetType,
              sent_from_url: window.location.href,
              requested_at: requestedAt,
            },
            metadata: {
              source: "internal-application-mfe",
              purpose: testProvider.purpose,
              channel: testChannel,
              provider_key: testProvider.key,
              provider_label: testProvider.label,
              notification_key: notificationKey,
              notification_template_id: selectedTestTemplate?.id || undefined,
              parameter_keys: testParameters ? Object.keys(testParameters) : undefined,
              target_type: platformNotificationTestTargetType,
              notification_context_id: context?.context_id,
              notification_thread_id: context?.thread_id,
              notification_preferences: notificationRequestPreferences,
              fallback_channels: platformNotificationTestTargetType === "user"
                ? undefined
                : context?.fallback_channels ?? notificationPreferences.fallback_channels,
              email: testChannel === "email"
                ? { target_domain: platformNotificationTestEmailTarget.split("@").pop() || undefined }
                : undefined,
              browser_push: testChannel === "browser_push" ? {
                permission: context?.browser_push.permission,
                subscription_id: context?.browser_push.subscription_id,
                browser_installation_id: context?.browser_push.browser_installation_id,
                target_browser_subscription_id: platformNotificationTestTargetType === "browser_subscription"
                  ? platformNotificationTestBrowserSubscriptionId
                  : undefined,
                target_user: platformNotificationTestTargetType === "user"
                  ? platformNotificationTestEmailTarget
                  : undefined,
              } : undefined,
            },
            idempotency_key: correlationId,
            correlation_id: correlationId,
          });
    const receipt = await submitPlatformContractOperation({
      type: "internal.platform.notification.queue",
      version: "1.0.0",
      payload: notificationPayload as JsonObject,
      idempotencyKey: correlationId,
      correlationId,
      priority: "normal",
      resource: {
        kind: "platform.notification-request",
        id: correlationId,
        displayName: `${testProvider.label} delivery test`,
      },
      metadata: { initiated_from: "notifications", durable_transport: "kafka" },
    }, { timeoutMs: 180_000 });
    const response = normalizePlatformNotificationQueueResponse(receipt.result);

    platformNotificationTestStatus = response.ok ? "sent" : "error";
    platformNotificationTestRequestId = response.notification_request_id;
    platformNotificationTestCorrelationId = response.correlation_id || correlationId;
    platformNotificationTestMessage = response.ok
      ? `Queued notification ${response.notification_request_id || "request"} with status ${response.status || "queued"}.`
      : "Notification service returned a response without ok=true.";
  } catch (error) {
    platformNotificationTestStatus = "error";
    platformNotificationTestMessage = formatPlatformManagementError(error, "Failed to send notification test.");
  } finally {
    render();
  }
}

function getDefaultPlatformAppDraft(seedName = ""): PlatformApp {
  const organization = getSelectedPlatformOrganization();
  const appKey = normalizePlatformAppKey(seedName || "app");
  const realm: PlatformRealm = "external";
  const domain = organization?.default_domain || platformManagementConfig.defaultDomain;
  const productionHostname = formatPlatformHostname(appKey, domain, getSelectedPlatformSettingsValue([
    ["deployment", "productionHostnamePattern"],
    ["deployment", "production_hostname_pattern"],
  ], platformManagementConfig.productionHostnamePattern));
  const previewHostname = formatPlatformHostname(appKey, domain, getSelectedPlatformSettingsValue([
    ["deployment", "previewHostnamePattern"],
    ["deployment", "preview_hostname_pattern"],
  ], platformManagementConfig.previewHostnamePattern));
  const productionUrl = productionHostname ? `https://${productionHostname}` : "";
  const previewUrl = previewHostname ? `https://${previewHostname}` : "";
  return {
    id: "",
    organization_id: organization?.id ?? null,
    organization_label: organization?.name ?? "",
    app_key: appKey,
    display_name: appKey,
    status: "draft",
    site_key: realm,
    keycloak_realm: realm,
    cloud_provider: organization?.default_cloud_provider || platformManagementConfig.defaultCloudProvider,
    deployment_strategy: normalizePlatformDeploymentStrategy(
      getSelectedPlatformSettingsValue([
        ["terraform", "deploymentStrategy"],
        ["terraform", "deployment_strategy"],
      ], platformManagementConfig.defaultDeploymentStrategy),
      platformManagementConfig.defaultDeploymentStrategy,
    ),
    deployment_status: "not_deployed",
    domain,
    production_hostname: productionHostname,
    preview_hostname: previewHostname,
    production_url: productionUrl,
    preview_url: previewUrl,
    cache_refresh_enabled: true,
    production_cache_refresh_url: buildPlatformCacheRefreshUrl(productionUrl),
    preview_cache_refresh_url: buildPlatformCacheRefreshUrl(previewUrl),
    app_auth_slug_production: appKey,
    app_auth_slug_preview: `${appKey}-preview`,
    terraform_workspace_production: appKey,
    terraform_workspace_preview: `${appKey}-preview`,
    terraform_project: getSelectedPlatformSettingsValue([["terraform", "project"], ["terraformProject"]], ""),
    template_source_repo: getSelectedPlatformSettingsValue([
      ["appRepository", "repository"],
      ["app_repository", "repository"],
      ["shellTemplate", "repository"],
      ["shell_template", "repository"],
      ["template", "repository"],
    ], platformManagementConfig.defaultTemplateSourceRepo),
    template_ref: getSelectedPlatformSettingsValue([
      ["appRepository", "ref"],
      ["app_repository", "ref"],
      ["shellTemplate", "ref"],
      ["shell_template", "ref"],
      ["template", "ref"],
    ], platformManagementConfig.defaultTemplateRef),
    template_commit_sha: "",
    last_deployed_at: null,
    deployed_app_version: null,
    last_error: "",
    config_json: {},
    date_created: nowStamp(),
    date_updated: null,
  };
}

function createUuid(): string {
  if (typeof crypto?.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16);
    const next = char === "x" ? value : (value & 0x3) | 0x8;
    return next.toString(16);
  });
}

function stripEmptyPlatformValues(data: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) {
      continue;
    }
    next[key] = value;
  }
  return next;
}

async function upsertPlatformOrganizationFromForm(form: HTMLFormElement): Promise<void> {
  const activeOrganization = getSelectedPlatformOrganization();
  try {
    const settings = parseJsonField(getValue(form, "settings_json"), "settings_json") ?? {};
    const payload = {
      organization_key: normalizePlatformAppKey(getValue(form, "organization_key")),
      name: getValue(form, "name") || "Organization",
      status: getValue(form, "status") || "active",
      description: getValue(form, "description"),
      default_domain: getValue(form, "default_domain") || platformManagementConfig.defaultDomain,
      default_cloud_provider: getValue(form, "default_cloud_provider") || platformManagementConfig.defaultCloudProvider,
      settings_json: settings,
    };

    if (activeOrganization?.id) {
      await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.updateOrganization, {
        path: { id: activeOrganization.id },
        body: payload,
      });
      setToast(`Updated organization ${payload.organization_key}.`, "success");
    } else {
      await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.createOrganization, {
        body: { id: createUuid(), ...payload },
      });
      setToast(`Created organization ${payload.organization_key}.`, "success");
    }

    creatingPlatformOrganization = false;
    await loadPlatformManagement(true);
  } catch (error) {
    setToast(formatPlatformManagementError(error, "Failed to save organization config."), "error");
  }
}

async function upsertPlatformAppFromForm(form: HTMLFormElement, deployAfterSave = true): Promise<void> {
  const existing = getEditingPlatformApp();
  const organization = getSelectedPlatformOrganization();
  try {
    const appKey = normalizePlatformAppKey(getValue(form, "app_key"));
    const realm = normalizePlatformRealm(getValue(form, "keycloak_realm"));
    const domain = organization?.default_domain || existing?.domain || platformManagementConfig.defaultDomain;
    const productionSubdomain = normalizePlatformAppKey(getValue(form, "production_subdomain") || appKey);
    const previewSubdomain = normalizePlatformAppKey(getValue(form, "preview_subdomain") || `${appKey}-preview`);
    const productionHostname = formatPlatformSubdomainHostname(productionSubdomain, domain);
    const previewHostname = formatPlatformSubdomainHostname(previewSubdomain, domain);
    const productionUrl = `https://${productionHostname}`;
    const previewUrl = `https://${previewHostname}`;
    const payload = stripEmptyPlatformValues({
      organization_id: organization?.id ?? existing?.organization_id ?? null,
      app_key: appKey,
      display_name: getValue(form, "display_name") || appKey,
      status: normalizePlatformAppStatus(getValue(form, "status")),
      site_key: realm,
      keycloak_realm: realm,
      cloud_provider:
        organization?.default_cloud_provider || existing?.cloud_provider || platformManagementConfig.defaultCloudProvider,
      deployment_strategy: normalizePlatformDeploymentStrategy(
        getValue(form, "deployment_strategy"),
        platformManagementConfig.defaultDeploymentStrategy,
      ),
      deployment_status: existing?.deployment_status ?? "not_deployed",
      domain,
      production_hostname: productionHostname,
      preview_hostname: previewHostname,
      production_url: productionUrl,
      preview_url: previewUrl,
      cache_refresh_enabled: parseBooleanInput(getValue(form, "cache_refresh_enabled")),
      production_cache_refresh_url: buildPlatformCacheRefreshUrl(productionUrl),
      preview_cache_refresh_url: buildPlatformCacheRefreshUrl(previewUrl),
      app_auth_slug_production: getValue(form, "app_auth_slug_production") || appKey,
      app_auth_slug_preview: getValue(form, "app_auth_slug_preview") || `${appKey}-preview`,
      terraform_workspace_production: getValue(form, "terraform_workspace_production") || appKey,
      terraform_workspace_preview: getValue(form, "terraform_workspace_preview") || `${appKey}-preview`,
      terraform_project: getValue(form, "terraform_project"),
      template_source_repo: getValue(form, "template_source_repo") || platformManagementConfig.defaultTemplateSourceRepo,
      template_ref: getValue(form, "template_ref") || platformManagementConfig.defaultTemplateRef,
      template_commit_sha: getValue(form, "template_commit_sha"),
      config_json: parseJsonField(getValue(form, "config_json"), "config_json") ?? {},
      last_error: "",
    });

    let savedApp: PlatformApp;
    let operationType: PlatformOperationType;
    if (existing?.id) {
      const response = await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.updateApp, {
        path: { id: existing.id },
        body: payload,
      });
      const savedRaw = asRecord(platformDirectusItem(response)) ?? {};
      savedApp = normalizePlatformApp({ ...existing, ...payload, ...savedRaw, id: existing.id });
      operationType =
        existing.deployment_status === "not_deployed" || existing.deployment_status === "destroyed" ? "create" : "update";
      setToast(deployAfterSave ? `Updated app ${appKey}; queueing deployment update...` : `Updated app ${appKey}.`, "success");
    } else {
      const id = createUuid();
      const response = await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.createApp, {
        body: { id, ...payload },
      });
      const savedRaw = asRecord(platformDirectusItem(response)) ?? {};
      savedApp = normalizePlatformApp({ ...payload, ...savedRaw, id: asString(savedRaw.id, id) });
      operationType = "create";
      editingPlatformAppId = savedApp.id;
      setToast(`Created app ${appKey}; registering authentication routes...`, "success");
    }

    await ensurePlatformAppAuthGatewayRegistrations(savedApp);

    if (deployAfterSave) {
      setToast(`Authentication routes registered for ${appKey}; queueing deployment...`, "success");
      await queuePlatformAppOperation(savedApp, operationType);
    } else {
      setToast(`Saved app ${appKey} and registered its authentication routes.`, "success");
      await loadPlatformManagement(true);
    }
  } catch (error) {
    setToast(formatPlatformManagementError(error, "Failed to save platform app."), "error");
  }
}

async function ensurePlatformAppAuthGatewayRegistrations(app: PlatformApp): Promise<void> {
  if (!isAuthGatewayConfigured()) {
    throw new Error("Auth gateway backend is not configured; unable to register application redirect URLs.");
  }

  const registrations: RegistryAuthGatewayAppUpsertPayload[] = [
    {
      slug: app.app_auth_slug_production || app.app_key,
      display_name: `${app.display_name || app.app_key} Production`,
      base_url: app.production_url,
      base_urls: [app.production_url],
      enabled: true,
      module_key: app.id,
    },
    {
      slug: app.app_auth_slug_preview || `${app.app_key}-preview`,
      display_name: `${app.display_name || app.app_key} Preview`,
      base_url: app.preview_url,
      base_urls: [app.preview_url],
      enabled: true,
      module_key: app.id,
    },
  ];

  for (const registration of registrations) {
    if (!registration.slug || !registration.base_url) {
      throw new Error("Both production and preview auth slugs and URLs are required before an app can be registered.");
    }
  }

  if (registrations[0].slug === registrations[1].slug) {
    throw new Error("Production and preview auth slugs must be different.");
  }

  await Promise.all(registrations.map((registration) => upsertAuthGatewayApp(registration)));
}

async function deleteOwnedPlatformAppAuthGatewayRegistrations(app: PlatformApp): Promise<void> {
  if (!isAuthGatewayConfigured()) {
    throw new Error("Auth gateway backend is not configured; refusing to delete the app without removing its owned authentication routes.");
  }

  const payload: RegistryAuthGatewayOwnedAppsDeletePayload = {
    module_key: app.id,
    apps: [
      {
        slug: app.app_auth_slug_production || app.app_key,
        base_url: app.production_url,
      },
      {
        slug: app.app_auth_slug_preview || `${app.app_key}-preview`,
        base_url: app.preview_url,
      },
    ],
  };

  if (payload.apps.some((entry) => !entry.slug || !entry.base_url)) {
    throw new Error("Both production and preview auth slugs and URLs are required before owned authentication routes can be removed.");
  }
  if (payload.apps[0].slug === payload.apps[1].slug) {
    throw new Error("Refusing to remove authentication routes because the production and preview auth slugs are identical.");
  }

  const deleteOwned = () => requestAuthGatewayJson<RegistryAuthGatewayOwnedAppsDeleteResponse>(
    authGatewayConfig.deleteOwnedPath,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  let response: RegistryAuthGatewayOwnedAppsDeleteResponse;
  try {
    response = await deleteOwned();
  } catch (error) {
    if (getHttpStatusFromError(error) !== 409) {
      throw error;
    }
    // Registrations created before app UUID ownership was added have a null
    // module_key. The registry permits claiming only an exact legacy URL match;
    // any different owner or URL remains a hard 409 and prevents deletion.
    await ensurePlatformAppAuthGatewayRegistrations(app);
    response = await deleteOwned();
  }

  if (!response.ok || !response.result || response.result.module_key !== app.id) {
    throw new Error("Owned auth app deletion failed: missing or mismatched deletion response.");
  }
}

async function queuePlatformAppOperation(app: PlatformApp, operationType: PlatformOperationType): Promise<void> {
  const inFlightKey = `${operationType}:${app.id}`;
  if (platformOperationInFlightKey) {
    return;
  }
  platformOperationInFlightKey = inFlightKey;
  render();

  try {
    const destructive = operationType === "destroy" || operationType === "delete";
    // Device routing is account-wide and stored on subscription records. Refresh it
    // before snapshotting the operation context so another device's preference
    // change is not replaced by this browser's stale IndexedDB value.
    await loadPreferenceBrowserSubscriptions(true, true);
    const notificationApp = getInternalOperationsNotificationApp();
    if (!notificationApp) {
      throw new Error(
        "The active internal/internal app must be loaded before an internal operation can queue notifications.",
      );
    }
    const notificationContext = await resolvePlatformBrowserNotificationContext(notificationApp, operationType);
    const idempotencyKey = `platform-app:${app.id}:${operationType}:${createUuid()}`;
    const receipt = await submitPlatformContractOperation({
      type: destructive
        ? "internal.platform.app-destroy.queue"
        : "internal.platform.app-deployment.queue",
      version: "1.0.0",
      payload: {
        app_id: app.id,
        app_key: app.app_key,
        realm: app.keycloak_realm,
        operation_type: operationType,
        notification_context: notificationContext as unknown as JsonObject,
      },
      idempotencyKey,
      correlationId: idempotencyKey,
      priority: destructive ? "high" : "normal",
      resource: {
        kind: "platform.app",
        id: app.id,
        displayName: `${app.keycloak_realm}/${app.app_key}`,
      },
      metadata: { initiated_from: "platform-management", durable_transport: "kafka" },
    }, {
      confirmed: destructive,
      timeoutMs: 180_000,
    });
    const resultRecord = asRecord(receipt.result) ?? {};
    const result: PlatformDeployQueueResponse = {
      ok: resultRecord.ok !== false,
      app_id: asString(resultRecord.app_id, app.id),
      operation_id: asString(resultRecord.operation_id, receipt.operationId),
      job_name: asString(resultRecord.job_name) || null,
      operation_type: normalizePlatformOperationType(resultRecord.operation_type),
      requested_operation_type: normalizePlatformOperationType(resultRecord.requested_operation_type),
      status: normalizePlatformOperationStatus(resultRecord.status),
      active: asBooleanValue(resultRecord.active) ?? undefined,
      duplicate: asBooleanValue(resultRecord.duplicate) ?? undefined,
      idempotent: asBooleanValue(resultRecord.idempotent) ?? undefined,
      message: asString(resultRecord.message),
    };
    if (result.duplicate) {
      setToast(
        `Deployment already ${result.status ?? "running"} for ${app.keycloak_realm}/${app.app_key}; tracking operation ${result.operation_id}.`,
        "info",
      );
      await loadPlatformManagement(true);
      ensurePlatformManagementStatusPoll();
      return;
    }
    const jobSuffix = result.job_name ? ` (${result.job_name})` : "";
    setToast(`Queued ${operationType} for ${app.keycloak_realm}/${app.app_key}${jobSuffix}.`, "success");
    await loadPlatformManagement(true);
    ensurePlatformManagementStatusPoll();
  } catch (error) {
    setToast(formatPlatformManagementError(error, "Failed to queue platform operation."), "error");
  } finally {
    platformOperationInFlightKey = null;
    render();
  }
}

async function cancelPlatformAppOperation(app: PlatformApp, operation: PlatformAppOperation): Promise<void> {
  if (platformOperationInFlightKey) {
    return;
  }
  if (!isPlatformOperationActive(operation)) {
    setToast(`Operation ${operation.id} is already ${getPlatformOperationEffectiveStatus(operation)}.`, "info");
    await loadPlatformManagement(true);
    return;
  }

  platformOperationInFlightKey = `cancel:${operation.id}:${app.id}`;
  render();
  try {
    const result = await requestPlatformAction<PlatformCancelOperationResponse>(
      PLATFORM_DEPLOY_ACTIONS.cancelOperation,
      {
        path: { id: operation.id },
        body: {
          reason: `Canceled from the internal application for ${app.keycloak_realm}/${app.app_key}.`,
        },
      },
    );
    if (!result.ok) {
      throw new Error(result.message || `Operation ${operation.id} could not be canceled.`);
    }
    const message = result.idempotent
      ? `Operation ${operation.id} is already ${result.status}.`
      : `Canceled ${operation.operation_type} for ${app.keycloak_realm}/${app.app_key}. You can start a new update after the status refreshes.`;
    setToast(message, result.canceled ? "success" : "info");
    await loadPlatformManagement(true);
  } catch (error) {
    setToast(formatPlatformManagementError(error, "Failed to cancel platform operation."), "error");
  } finally {
    platformOperationInFlightKey = null;
    render();
  }
}

async function savePlatformDeploySecretsFromForm(form: HTMLFormElement): Promise<void> {
  if (platformDeploySecretsLoading || platformDeploySecretsSaving) {
    return;
  }

  try {
    setPlatformDeploySecretsDialogFeedback(form, "Checking deploy secret values...", "info");
    const payload = platformDeploySecretsPayloadFromForm(form);
    platformDeploySecretsDraft = payload;
    const requiredKeys: Array<keyof PlatformDeploySecretsInput> = [
      "tfe_token",
      "tfe_agent_pool_id",
      "tfe_organization",
      "cloudflare_token",
      "cloudflare_account_id",
      "cloudflare_zone_id",
      ...(payload.github_auth_mode === "github_app"
        ? [
            "github_app_id" as const,
            "github_app_installation_id" as const,
            ...(platformDeploySecretsConfiguredKeys.has("github_app_private_key")
              ? []
              : ["github_app_private_key" as const]),
          ]
        : ["github_token" as const]),
    ];
    const missing = requiredKeys
      .map((key) => [key, payload[key]] as const)
      .filter(([, value]) => !value.trim())
      .map(([key]) => key.replace(/_/g, " "));
    if (missing.length > 0) {
      setPlatformDeploySecretsDialogFeedback(
        form,
        `Enter all deploy secret values before saving: ${missing.join(", ")}.`,
        "error",
      );
      return;
    }
    if (!payload.tfe_agent_pool_id.startsWith("apool-")) {
      setPlatformDeploySecretsDialogFeedback(form, "Terraform Cloud agent pool id must start with apool-.", "error");
      return;
    }

    platformDeploySecretsSaving = true;
    setPlatformDeploySecretsDialogFeedback(form, "Saving platform deploy secrets to Vault...", "info");
    setPlatformDeploySecretsFormBusy(form, true);
    await requestPlatformAction<Record<string, unknown>>(PLATFORM_DEPLOY_ACTIONS.saveSecrets, {
      body: payload,
    });
    setPlatformDeploySecretsDialogFeedback(form, "Verifying saved deploy secret values...", "info");
    const verifyPayload = await requestPlatformAction<unknown>(PLATFORM_DEPLOY_ACTIONS.loadSecrets);
    const verifyResponse = asRecord(verifyPayload) ?? {};
    const configuredKeys = new Set(
      asArray(verifyResponse.configured_keys)
        .map((key) => asString(key))
        .filter(Boolean),
    );
    const expectedKeys = payload.github_auth_mode === "github_app"
      ? ["github_app_id", "github_app_installation_id", "github_app_private_key"]
      : ["github_token"];
    const missingSavedKeys = expectedKeys.filter((key) => !configuredKeys.has(key));
    if (missingSavedKeys.length > 0) {
      throw new Error(`Platform deploy secrets were not saved correctly: ${missingSavedKeys.join(", ")}.`);
    }
    platformDeploySecretsDialogOpen = false;
    platformDeploySecretsFeedback = null;
    platformDeploySecretsConfiguredKeys = new Set<string>();
    platformDeploySecretsSaving = false;
    setToast("Platform deploy secrets were saved to Vault.", "success");
  } catch (error) {
    platformDeploySecretsSaving = false;
    const message = formatPlatformManagementError(error, "Failed to save platform deploy secrets.");
    setPlatformDeploySecretsFormBusy(form, false);
    setPlatformDeploySecretsDialogFeedback(form, message, "error");
    setToast(message, "error");
  }
}

function platformDeploySecretsPayloadFromForm(form: HTMLFormElement): PlatformDeploySecretsInput {
  const fieldValue = (name: keyof PlatformDeploySecretsInput): string => {
    const control = getOptionalControl(form, name);
    return (control ? control.value : platformDeploySecretsDraft[name]).trim();
  };
  const githubAuthMode = platformDeploySecretsDraft.github_auth_mode === "github_app"
    || fieldValue("github_auth_mode") === "github_app"
    ? "github_app"
    : "token";
  return {
    tfe_token: fieldValue("tfe_token"),
    tfe_agent_pool_id: fieldValue("tfe_agent_pool_id"),
    tfe_organization: fieldValue("tfe_organization"),
    cloudflare_token: fieldValue("cloudflare_token"),
    cloudflare_account_id: fieldValue("cloudflare_account_id"),
    cloudflare_zone_id: fieldValue("cloudflare_zone_id"),
    github_auth_mode: githubAuthMode,
    github_token: githubAuthMode === "token" ? fieldValue("github_token") : "",
    github_app_id: githubAuthMode === "github_app" ? fieldValue("github_app_id") : "",
    github_app_installation_id: githubAuthMode === "github_app" ? fieldValue("github_app_installation_id") : "",
    github_app_private_key: githubAuthMode === "github_app" ? fieldValue("github_app_private_key") : "",
  };
}

async function openPlatformDeploySecretsDialog(): Promise<void> {
  if (platformDeploySecretsLoading || platformDeploySecretsSaving) {
    return;
  }

  platformDeploySecretsDialogOpen = true;
  platformDeploySecretsLoading = true;
  platformDeploySecretsDraft = emptyPlatformDeploySecretsDraft();
  platformDeploySecretsConfiguredKeys = new Set<string>();
  platformDeploySecretsFeedback = { message: "Loading saved platform deploy secrets from Vault...", tone: "info" };
  render();

  try {
    const payload = await requestPlatformAction<unknown>(PLATFORM_DEPLOY_ACTIONS.loadSecrets);
    const response = asRecord(payload) ?? {};
    platformDeploySecretsConfiguredKeys = new Set(
      asArray(response.configured_keys)
        .map((key) => asString(key))
        .filter(Boolean),
    );
    platformDeploySecretsDraft = normalizePlatformDeploySecretsPayload(payload);
    if (response.values_returned === false) {
      const configuredKeys = asArray(response.configured_keys)
        .map((key) => asString(key))
        .filter(Boolean);
      platformDeploySecretsFeedback = {
        message: configuredKeys.length > 0
          ? "Saved deploy secrets are configured, but this service is not returning secret values. Enter all values to replace them."
          : "This service is not returning deploy secret values. Enter all values before saving.",
        tone: "info",
      };
    } else {
      platformDeploySecretsFeedback = null;
    }
  } catch (error) {
    const message = formatPlatformManagementError(error, "Failed to load platform deploy secrets.");
    platformDeploySecretsFeedback = { message, tone: "error" };
    setToast(message, "error");
  } finally {
    platformDeploySecretsLoading = false;
    render();
  }
}

function openPlatformAppConfirmationDialog(
  app: PlatformApp,
  action: PlatformAppConfirmationAction,
  onConfirm?: () => Promise<void> | void,
  operationId?: string,
): void {
  if (platformOperationInFlightKey) {
    return;
  }
  platformAppConfirmationDialog = { action, appId: app.id, operationId, onConfirm };
  render();
}

function closePlatformAppConfirmationDialog(): void {
  if (platformOperationInFlightKey) {
    return;
  }
  platformAppConfirmationDialog = null;
  render();
}

async function confirmPlatformAppConfirmationDialog(): Promise<void> {
  if (!platformAppConfirmationDialog || platformOperationInFlightKey) {
    return;
  }

  const dialogState = platformAppConfirmationDialog;
  const app = getPlatformAppById(dialogState.appId);
  platformAppConfirmationDialog = null;
  render();

  if (!app) {
    setToast("The selected app is no longer available.", "error");
    return;
  }

  if (dialogState.onConfirm) {
    await dialogState.onConfirm();
    return;
  }

  if (dialogState.action === "update") {
    await queuePlatformAppOperation(app, "update");
    return;
  }
  if (dialogState.action === "cancel") {
    const operation = platformAppOperations.find((entry) => entry.id === dialogState.operationId);
    if (!operation || operation.app_id !== app.id) {
      setToast("The selected active operation is no longer available.", "error");
      await loadPlatformManagement(true);
      return;
    }
    await cancelPlatformAppOperation(app, operation);
    return;
  }
  await deletePlatformApp(app);
}

function setPlatformDeploySecretsFormBusy(form: HTMLFormElement, isBusy: boolean): void {
  form.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
    input.disabled = isBusy;
  });
  form.querySelectorAll<HTMLTextAreaElement>("textarea").forEach((textarea) => {
    textarea.disabled = isBusy;
  });
  form.querySelectorAll<HTMLSelectElement>("select").forEach((select) => {
    select.disabled = isBusy;
  });
  const cancelButton = form.querySelector<HTMLButtonElement>("[data-cancel]");
  if (cancelButton) {
    cancelButton.disabled = isBusy;
    cancelButton.textContent = isBusy ? "Saving..." : "Cancel";
  }
  const saveButton = form.querySelector<HTMLButtonElement>("[data-save]");
  if (saveButton) {
    saveButton.disabled = isBusy;
    saveButton.textContent = isBusy ? "Saving..." : "Save secrets";
  }
}

function setPlatformDeploySecretsDialogFeedback(
  form: HTMLFormElement,
  message: string,
  tone: PlatformDeploySecretsFeedback["tone"],
): void {
  platformDeploySecretsFeedback = { message, tone };
  const feedback = form.querySelector<HTMLElement>("[data-platform-secrets-feedback]");
  if (!feedback) {
    return;
  }
  feedback.className = `platform-secrets-form__status platform-secrets-form__status--${tone}`;
  feedback.textContent = message;
}

async function deletePlatformApp(app: PlatformApp): Promise<void> {
  if (!canDeletePlatformAppRecord(app)) {
    try {
      await ensurePlatformAppAuthGatewayRegistrations(app);
    } catch (error) {
      setToast(formatPlatformManagementError(error, "Refusing to delete app because its authentication routes could not be ownership-verified."), "error");
      return;
    }
    await queuePlatformAppOperation(app, "delete");
    return;
  }

  const inFlightKey = `delete:${app.id}`;
  platformOperationInFlightKey = inFlightKey;
  render();
  try {
    await deleteOwnedPlatformAppAuthGatewayRegistrations(app);
    await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.deleteApp, {
      path: { id: app.id },
    });
    if (editingPlatformAppId === app.id) {
      editingPlatformAppId = null;
    }
    if (selectedPlatformAppDetailId === app.id) {
      selectedPlatformAppDetailId = null;
    }
    if (platformNotificationTargetAppId === app.id) {
      platformNotificationTargetAppId = null;
      platformNotificationTargetOrganizationId = null;
      resetPlatformNotificationTestState();
      clearPlatformNotificationSubscriptionBrowserState("Load subscription stats or browse records for the selected app.");
    }
    setToast(`Deleted app ${app.keycloak_realm}/${app.app_key}.`, "success");
    await loadPlatformManagement(true);
  } catch (error) {
    setToast(formatPlatformManagementError(error, "Failed to delete app."), "error");
  } finally {
    platformOperationInFlightKey = null;
    render();
  }
}

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function buildCloudBillingQueryParams(): URLSearchParams {
  const params = new URLSearchParams();
  const end = new Date();
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  params.set("from", formatDateOnly(start));
  params.set("to", formatDateOnly(end));
  params.set("currency", cloudBillingConfig.currency);
  params.set("lookbackDays", String(cloudBillingConfig.lookbackDays));
  if (cloudBillingConfig.services.length > 0) {
    params.set("serviceIds", cloudBillingConfig.services.join(","));
  }
  return params;
}

function isLocalCloudBillingDevHost(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "::1"
  );
}

function shouldUseLocalCloudBillingFallback(error: unknown): boolean {
  if (!cloudBillingConfig.allowLocalFallback || !isLocalCloudBillingDevHost()) {
    return false;
  }
  const status = getHttpStatusFromError(error);
  return status === null || status >= 400;
}

function createLocalCloudBillingService(
  serviceId: string,
  name: string,
  provider: CloudBillingProvider,
  accountRef: string,
  environment: string,
  owner: string,
  monthToDateCost: number,
  previousMonthCost: number,
  budgetMonthly: number,
  breakdown: Array<{ label: string; amount: number }>,
  providerLabel = "",
): CloudBillingServiceCost {
  const now = new Date();
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const daysElapsed = Math.max(1, now.getUTCDate());
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  const forecastCost = (monthToDateCost / daysElapsed) * daysInMonth;
  const dailyAverageCost = monthToDateCost / daysElapsed;
  const costChangePercent = previousMonthCost > 0
    ? ((monthToDateCost - previousMonthCost) / previousMonthCost) * 100
    : 0;
  const currency = cloudBillingConfig.currency;
  const normalizedBreakdown = breakdown.map((entry) => ({
    label: entry.label,
    amount: entry.amount,
    currency,
    percent: monthToDateCost > 0 ? (entry.amount / monthToDateCost) * 100 : 0,
  }));
  return {
    serviceId,
    name,
    provider,
    providerLabel: getCloudBillingProviderLabel(provider, providerLabel),
    accountRef,
    region: "multi-region",
    environment,
    owner,
    currency,
    periodStart: formatDateOnly(periodStart),
    periodEnd: formatDateOnly(now),
    monthToDateCost,
    forecastCost,
    previousMonthCost,
    budgetMonthly,
    dailyAverageCost,
    costChangePercent,
    status: normalizeCloudBillingStatus("", forecastCost, budgetMonthly),
    lastUpdated: nowStamp(),
    breakdown: normalizedBreakdown,
  };
}

function getLocalCloudBillingFallbackSummary(): CloudBillingSummary {
  const localServices = [
    createLocalCloudBillingService(
      "oci-directus-db",
      "Directus Database VM",
      "oci",
      "oci-prod-tenancy",
      "Production",
      "Platform Ops",
      842.35,
      791.2,
      1_250,
      [
        { label: "Compute", amount: 408.18 },
        { label: "Block storage", amount: 314.09 },
        { label: "Network", amount: 120.08 },
      ],
    ),
    createLocalCloudBillingService(
      "aws-edge-services",
      "Edge and Registry Services",
      "aws",
      "aws-shared-prod",
      "Production",
      "Platform Ops",
      628.47,
      571.14,
      900,
      [
        { label: "CloudFront", amount: 214.66 },
        { label: "S3", amount: 183.92 },
        { label: "Lambda", amount: 142.61 },
        { label: "Route 53", amount: 87.28 },
      ],
    ),
    createLocalCloudBillingService(
      "gcp-observability",
      "Observability and Analytics",
      "gcp",
      "gcp-platform-observability",
      "Shared",
      "Data Platform",
      487.92,
      522.4,
      700,
      [
        { label: "BigQuery", amount: 214.22 },
        { label: "Cloud Logging", amount: 151.38 },
        { label: "Cloud Storage", amount: 122.32 },
      ],
    ),
    createLocalCloudBillingService(
      "azure-identity",
      "Identity Integration",
      "azure",
      "azure-platform-subscription",
      "Shared",
      "Security",
      238.56,
      207.89,
      320,
      [
        { label: "App Service", amount: 112.48 },
        { label: "Key Vault", amount: 59.12 },
        { label: "Monitor", amount: 66.96 },
      ],
    ),
    createLocalCloudBillingService(
      "serverpronto-miami-colocation",
      "ServerPronto Miami Colocation",
      "generic",
      "serverpronto-miami",
      "Production",
      "Platform Ops",
      0,
      0,
      0,
      [
        { label: "Colocation recurring charge", amount: 0 },
      ],
      "ServerPronto",
    ),
  ];
  const filtered = cloudBillingConfig.services.length > 0
    ? localServices.filter((service) => cloudBillingConfig.services.includes(service.serviceId))
    : localServices;
  const services = filtered.length > 0 ? filtered : localServices;
  const currency = cloudBillingConfig.currency;
  const totals = {
    monthToDateCost: services.reduce((total, service) => total + service.monthToDateCost, 0),
    forecastCost: services.reduce((total, service) => total + service.forecastCost, 0),
    previousMonthCost: services.reduce((total, service) => total + service.previousMonthCost, 0),
    budgetMonthly: services.reduce((total, service) => total + service.budgetMonthly, 0),
    dailyAverageCost: services.reduce((total, service) => total + service.dailyAverageCost, 0),
  };
  return {
    ok: true,
    generatedAt: nowStamp(),
    currency,
    periodStart: services[0]?.periodStart ?? "",
    periodEnd: services[0]?.periodEnd ?? "",
    totals,
    providerTotals: buildCloudBillingProviderTotals(services, currency),
    services,
    warnings: ["Showing local sample billing data because the billing backend is not reachable from preview."],
  };
}

async function loadCloudBillingSummary(force = false): Promise<void> {
  if (cloudBillingLoading) {
    return;
  }
  if (cloudBillingLoaded && !force) {
    return;
  }

  cloudBillingLoading = true;
  cloudBillingError = null;
  render();

  try {
    const queryParams = buildCloudBillingQueryParams();
    const payload = await requestCloudBillingAction<unknown>({
      action: "summary",
      from: queryParams.get("from") ?? "",
      to: queryParams.get("to") ?? "",
      currency: cloudBillingConfig.currency,
      lookbackDays: cloudBillingConfig.lookbackDays,
      serviceIds: cloudBillingConfig.services.join(","),
      service_ids: cloudBillingConfig.services,
    });
    cloudBillingSummary = normalizeCloudBillingSummaryPayload(payload);
    cloudBillingLoaded = true;
  } catch (error) {
    if (shouldUseLocalCloudBillingFallback(error)) {
      cloudBillingSummary = getLocalCloudBillingFallbackSummary();
      cloudBillingLoaded = true;
      cloudBillingError = null;
    } else {
      cloudBillingError = error instanceof Error ? error.message : "Unable to load cloud billing data.";
      cloudBillingSummary = null;
      cloudBillingLoaded = false;
    }
  } finally {
    cloudBillingLoading = false;
    render();
  }
}

function parseJsonField(raw: string, field: string): Record<string, unknown> | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed === null || typeof parsed !== "object") {
      throw new Error();
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new Error(`${field} must be valid JSON object text.`);
  }
}

function toRefUrl(value: Record<string, unknown>): string {
  const candidate = value.url;
  return asString(candidate, "");
}

function parseBooleanInput(raw: string): boolean {
  const normalized = asString(raw, "").toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on";
}

function findAuthGatewayApp(slug: string): RegistryAuthGatewayApp | null {
  for (const app of authGatewayApps) {
    if (app.slug === slug) {
      return app;
    }
  }
  return null;
}

function isBusy(): boolean {
  return (
    mfeListLoading
    || mfeDetailsLoading
    || authGatewayAppsLoading
    || systemStatusLoading
    || systemStatusSystemsLoading
    || runtimeStatusLoading
    || cloudBillingLoading
    || platformManagementLoading
    || Boolean(platformOperationInFlightKey)
  );
}

function isMfeModuleDetailsLoading(moduleKey: string | null): boolean {
  return Boolean(moduleKey && mfeDetailsLoading && mfeDetailsLoadingModuleKey === moduleKey);
}

function createLoadingIndicator(message: string): HTMLElement {
  return createElement("div", (row) => {
    row.className = "loading-indicator loading-indicator--centered";
    row.setAttribute("role", "status");
    row.setAttribute("aria-live", "polite");
    row.append(
      createElement("span", (spinner) => {
        spinner.className = "loading-indicator__spinner";
        spinner.setAttribute("aria-hidden", "true");
      }),
      createElement("span", (label) => {
        label.className = "loading-indicator__text";
        label.textContent = message;
      }),
    );
  });
}

function createIdempotencyKey(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

  async function loadMfeCatalog(keepSelection = false): Promise<void> {
  if (mfeListLoading) {
    return;
  }
  const requestId = ++mfeListLoadSequence;
  mfeListLoading = true;
  mfeListLoaded = false;
  persistRegistryFilters();
  setToast("Loading module list from registry...", "info");
  render();

  try {
    const pageSize = normalizePageSize(
      mfeRegistryConfig.pageSize,
      MFE_MODULE_PAGE_SIZE_OPTIONS,
      DEFAULT_MFE_MODULE_PAGE_SIZE,
    );
    const offset = normalizeOffsetValue(mfeRegistryConfig.offset);
    mfeRegistryConfig = {
      ...mfeRegistryConfig,
      pageSize,
      offset,
    };
    const params = new URLSearchParams();
    params.set("channel", mfeRegistryConfig.channel);
    params.set("limit", String(pageSize));
    params.set("offset", String(offset));
    if (mfeRegistryConfig.query.trim()) {
      params.set("q", mfeRegistryConfig.query.trim());
    }

    const response = await requestMfeRegistryJson<RegistryModuleListResponse>(
      `/api/modules?${params.toString()}`,
      {
        method: "GET",
      },
    );

    const normalizedItems = asArray(response.items)
      .map(normalizeMfeEntry)
      .sort((left, right) => {
        const dateCompare = compareDateStringsByPreference(left.updated_at, right.updated_at);
        return dateCompare !== 0 ? dateCompare : left.module_key.localeCompare(right.module_key);
      });
    const responseTotal = Number(response.total ?? normalizedItems.length);
    mfeCatalogTotal = Number.isFinite(responseTotal) && responseTotal >= 0 ? Math.trunc(responseTotal) : normalizedItems.length;
    state.mfeCatalog = normalizedItems;
    if (!keepSelection) {
      mfeRegistryConfig.selectedModuleKey = null;
      mfeRegistryConfig.versionOffset = 0;
    }

    if (mfeRegistryConfig.selectedModuleKey) {
      const exists = normalizedItems.some((entry) => entry.module_key === mfeRegistryConfig.selectedModuleKey);
      if (!exists) {
        mfeRegistryConfig.selectedModuleKey = null;
        mfeRegistryConfig.versionOffset = 0;
      }
      if (mfeRegistryConfig.selectedModuleKey) {
        await loadMfeDetails(mfeRegistryConfig.selectedModuleKey, true);
      } else {
        mfeRegistryDetails = null;
      }
    } else {
      mfeRegistryDetails = null;
      }

    if (requestId !== mfeListLoadSequence) {
      return;
    }
    persistMfeRegistryConfig();
    mfeListLoaded = true;
    setToast(`Loaded ${normalizedItems.length} of ${mfeCatalogTotal} module(s).`, "success");
  } catch (error) {
    if (requestId !== mfeListLoadSequence) {
      return;
    }
    setToast(error instanceof Error ? error.message : "Failed to load module catalog.", "error");
  } finally {
    if (requestId !== mfeListLoadSequence) {
      return;
    }
    mfeListLoading = false;
    render();
  }
}

  async function loadMfeDetails(moduleKey: string, keepSelection = false): Promise<void> {
  const requestId = ++mfeDetailsLoadSequence;
  mfeDetailsLoading = true;
  mfeDetailsLoadingModuleKey = moduleKey;
    render();

  try {
    const versionPageSize = normalizePageSize(
      mfeRegistryConfig.versionPageSize,
      MFE_VERSION_PAGE_SIZE_OPTIONS,
      DEFAULT_MFE_VERSION_PAGE_SIZE,
    );
    const versionOffset = normalizeOffsetValue(mfeRegistryConfig.versionOffset);
    mfeRegistryConfig = {
      ...mfeRegistryConfig,
      versionPageSize,
      versionOffset,
    };
    const params = new URLSearchParams();
    params.set("versions_limit", String(versionPageSize));
    params.set("versions_offset", String(versionOffset));
    const data = await requestMfeRegistryJson<RegistryModuleResponse>(
      `/api/modules/${encodeURIComponent(moduleKey)}?${params.toString()}`,
      { method: "GET" },
    );
    if (requestId !== mfeDetailsLoadSequence) {
      return;
    }
    mfeRegistryDetails = normalizeMfeDetails(data);
    if (!keepSelection) {
      setToast(`Loaded details for ${moduleKey}.`, "success");
    }
    if (mfeRegistryConfig.selectedModuleKey !== moduleKey) {
      setConfigValue("selectedModuleKey", moduleKey);
    }
  } catch (error) {
    if (requestId !== mfeDetailsLoadSequence) {
      return;
    }
    setToast(error instanceof Error ? error.message : "Failed to load module details.", "error");
    if (!keepSelection) {
      setConfigValue("selectedModuleKey", "");
      persistRegistryFilters();
      mfeRegistryDetails = null;
    }
    mfeRegistryDetails = null;
  } finally {
    if (requestId !== mfeDetailsLoadSequence) {
      return;
    }
    mfeDetailsLoading = false;
    mfeDetailsLoadingModuleKey = null;
    render();
  }
}

async function publishMfeFromForm(form: HTMLFormElement): Promise<void> {
  try {
    const moduleKey = getValue(form, "module_key");
    if (!moduleKey) {
      throw new Error("No module selected. Pick a module from the list before publishing.");
    }

    const moduleVersion = getValue(form, "module_version");
    if (!moduleVersion) {
      throw new Error("module_version is required.");
    }

    const channelRaw = getValue(form, "channel");
    if (!isPublishChannel(channelRaw)) {
      throw new Error("channel must be preview or prod.");
    }

    const publishedAtRaw = getValue(form, "published_at");
    const provider = getValue(form, "provider");
    const componentType = getValue(form, "component_type");
    const bundleUrl = getValue(form, "bundle_url");
    const manifestUrl = getValue(form, "manifest_url");
    const releaseText = getValue(form, "release");
    const definitionText = getValue(form, "definition");
    const seedText = getValue(form, "seed");
    const checksumsText = getValue(form, "checksums");
    const idempotencyKey = getValue(form, "idempotency_key");

    const bundleFile = getFile(form, "bundle_file");
    const manifestFile = getFile(form, "manifest_file");
    const useMultipart = Boolean(bundleFile || manifestFile);

    const release = parseJsonField(releaseText, "release");
    const definition = parseJsonField(definitionText, "definition");
    const seed = parseJsonField(seedText, "seed");
    const checksums = parseJsonField(checksumsText, "checksums");

    if (!bundleUrl && !bundleFile) {
      throw new Error("bundle_url or bundle_file is required.");
    }
    if (!manifestUrl && !manifestFile) {
      throw new Error("manifest_url or manifest_file is required.");
    }

    let response: unknown;
    const requestId = idempotencyKey.trim() || createIdempotencyKey("publish");

    if (useMultipart) {
      const payload = new FormData();
      payload.append("module_key", moduleKey);
      payload.append("module_version", moduleVersion);
      payload.append("channel", channelRaw);
      payload.append("published_at", publishedAtRaw);
      if (provider) payload.append("provider", provider);
      if (componentType) payload.append("component_type", componentType);
      if (bundleUrl) payload.append("bundle_url", bundleUrl);
      if (manifestUrl) payload.append("manifest_url", manifestUrl);
      if (release) payload.append("release", JSON.stringify(release));
      if (definition) payload.append("definition", JSON.stringify(definition));
      if (seed) payload.append("seed", JSON.stringify(seed));
      if (checksums) payload.append("checksums", JSON.stringify(checksums));
      if (bundleFile) payload.append("bundle_file", bundleFile);
      if (manifestFile) payload.append("manifest_file", manifestFile);

      const multipartHeaders = new Headers({ accept: "application/json" });
      multipartHeaders.set("x-idempotency-key", requestId);
      response = await requestMfeRegistryJson<unknown>("/v1/modules/publish", {
        method: "POST",
        headers: multipartHeaders,
        body: payload,
      });
    } else {
      const payloadBody = {
        module_key: moduleKey,
        module_version: moduleVersion,
        channel: channelRaw,
        published_at: publishedAtRaw || undefined,
        provider: provider || undefined,
        component_type: componentType || undefined,
        bundle_url: bundleUrl,
        manifest_url: manifestUrl,
        release,
        definition,
        seed,
        checksums,
      };

      response = await requestMfeRegistryJson<unknown>("/v1/modules/publish", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          "x-idempotency-key": requestId,
        },
        body: JSON.stringify(payloadBody),
      });
    }

    if (!response) {
      throw new Error("Publish returned no response payload.");
    }

    setToast("Module published successfully.", "success");
    await loadMfeCatalog(true);
  } catch (error) {
    setToast(error instanceof Error ? error.message : "Publish failed.", "error");
  }
}

async function promoteMfeVersion(
  moduleKey: string,
  moduleVersion: string,
  sourceChannel: PublishChannel,
  targetChannel: PublishChannel,
): Promise<void> {
  if (!moduleKey || !moduleVersion) {
    setToast("Missing promotion identifiers.", "error");
    return;
  }

  try {
    const headers = new Headers();
    headers.set("content-type", "application/json");
    headers.set("accept", "application/json");
    headers.set("x-idempotency-key", createIdempotencyKey("promote"));

    const response = await requestMfeRegistryJson<Record<string, unknown>>(
      "/v1/modules/promote",
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          module_key: moduleKey,
          module_version: moduleVersion,
          source_channel: sourceChannel,
          target_channel: targetChannel,
        }),
      },
    );

    setToast(`Promoted ${moduleKey}@${moduleVersion} (${sourceChannel} -> ${targetChannel}).`, "success");
    await loadMfeCatalog(true);
    if (response && typeof response === "object" && "module_key" in response) {
      void loadMfeDetails(moduleKey, true);
    }
  } catch (error) {
    setToast(error instanceof Error ? error.message : "Failed to promote version.", "error");
  }
}

async function loadAuthGatewayApps(keepSelection = false): Promise<void> {
  if (authGatewayAppsLoading) {
    return;
  }

  if (!isAuthGatewayConfigured()) {
    authGatewayApps = [];
    authGatewayAppsTotal = 0;
    editingAuthGatewayAppSlug = null;
    setToast("Auth gateway backend is not configured; skipping auth app load.", "info");
    render();
    return;
  }

  authGatewayAppsLoading = true;
  persistRegistryFilters();
  setToast("Loading auth gateway apps...", "info");

  try {
    const params = new URLSearchParams();
    params.set("enabled", authGatewayAppsFilter);
    params.set("limit", String(AUTH_APP_LIST_LIMIT));
    const response = await requestAuthGatewayJson<RegistryAuthGatewayAppListResponse>(
      appendQueryToPath(authGatewayConfig.appsPath, params),
      { method: "GET" },
    );

    authGatewayApps = asArray(response.items).map(normalizeAuthGatewayApp);
    authGatewayAppsTotal = typeof response.total === "number" && Number.isFinite(response.total) && response.total >= 0
      ? Math.floor(response.total)
      : authGatewayApps.length;

    const available = authGatewayApps;
    if (!keepSelection) {
      editingAuthGatewayAppSlug = available[0]?.slug ?? null;
    }
    if (editingAuthGatewayAppSlug && !available.some((entry) => entry.slug === editingAuthGatewayAppSlug)) {
      editingAuthGatewayAppSlug = available[0]?.slug ?? null;
    }
    if (available.length === 0) {
      editingAuthGatewayAppSlug = null;
    }
    setToast(`Loaded ${available.length} auth app(s).`, "success");
  } catch (error) {
    const status = getHttpStatusFromError(error);
    if (status === 401) {
      authGatewayApps = [];
      authGatewayAppsTotal = 0;
      editingAuthGatewayAppSlug = null;
      setToast("Auth gateway apps endpoint requires authentication; continuing without auth app data.", "info");
    } else {
      setToast(error instanceof Error ? error.message : "Failed to load auth gateway apps.", "error");
    }
  } finally {
    authGatewayAppsLoading = false;
    render();
  }
}

async function loadAuthGatewayApp(slug: string): Promise<void> {
  if (!isAuthGatewayConfigured()) {
    setToast("Auth gateway backend is not configured; unable to load auth app details.", "info");
    return;
  }

  try {
    const response = await requestAuthGatewayJson<unknown>(
      resolveAuthGatewayTemplate(authGatewayConfig.appPath, { slug }),
      {
        method: "GET",
      },
    );
    const normalized = normalizeAuthGatewayApp(response);
    const next = authGatewayApps.findIndex((entry) => entry.slug === normalized.slug);
    if (next >= 0) {
      authGatewayApps[next] = normalized;
    } else {
      authGatewayApps = [normalized, ...authGatewayApps];
    }
    editingAuthGatewayAppSlug = normalized.slug;
    setToast(`Loaded auth app ${normalized.slug}.`, "success");
    render();
  } catch (error) {
    setToast(error instanceof Error ? error.message : "Failed to load auth gateway app.", "error");
  }
}

async function upsertAuthGatewayApp(payload: RegistryAuthGatewayAppUpsertPayload): Promise<RegistryAuthGatewayApp> {
  if (!isAuthGatewayConfigured()) {
    throw new Error("Auth gateway backend is not configured.");
  }

  const response = await requestAuthGatewayJson<RegistryAuthGatewayAppUpsertResponse>(
    authGatewayConfig.upsertPath,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  if (!response.ok || !response.app) {
    throw new Error("Auth app upsert failed: missing app response.");
  }

  return normalizeAuthGatewayApp(response.app);
}

async function upsertAuthGatewayAppFromForm(form: HTMLFormElement): Promise<void> {
  try {
    const slug = getValue(form, "auth_app_slug");
    if (!slug) {
      throw new Error("auth app slug is required.");
    }

    const displayName = getValue(form, "auth_app_display_name");
    if (!displayName) {
      throw new Error("display_name is required.");
    }

    const baseUrl = getValue(form, "auth_app_base_url");
    if (!baseUrl) {
      throw new Error("base_url is required.");
    }

    const enabledRaw = getValue(form, "auth_app_enabled");
    const enabled = parseBooleanInput(enabledRaw);
    const moduleKey = getValue(form, "auth_app_module_key");
    const baseUrlsRaw = getValue(form, "auth_app_base_urls");
    const baseUrls = parseAuthGatewayBaseUrls(baseUrl, baseUrlsRaw);
    if (baseUrls.length === 0) {
      throw new Error("At least one base URL is required.");
    }

    const payload: RegistryAuthGatewayAppUpsertPayload = {
      slug,
      display_name: displayName,
      base_url: baseUrl,
      base_urls: baseUrls,
      enabled,
    };
    if (moduleKey) {
      payload.module_key = moduleKey;
    }

    const result = await upsertAuthGatewayApp(payload);
    setToast(`Auth app ${result.slug} upserted successfully.`, "success");
    editingAuthGatewayAppSlug = result.slug;
    await loadAuthGatewayApps(true);
  } catch (error) {
    setToast(error instanceof Error ? error.message : "Failed to upsert auth app.", "error");
  }
}

async function setAuthGatewayAppEnabled(app: RegistryAuthGatewayApp, nextEnabled: boolean): Promise<void> {
  if (!isAuthGatewayConfigured()) {
    setToast("Auth gateway backend is not configured; cannot update auth app.", "info");
    return;
  }

  try {
    const baseUrls = app.base_urls.length > 0 ? app.base_urls : [app.base_url];
    const payload: RegistryAuthGatewayAppUpsertPayload = {
      slug: app.slug,
      display_name: app.display_name,
      base_url: app.base_url,
      base_urls: baseUrls,
      enabled: nextEnabled,
    };
    if (app.module_key) {
      payload.module_key = app.module_key;
    }

    const result = await upsertAuthGatewayApp(payload);
    editingAuthGatewayAppSlug = result.slug;
    setToast(`Auth app ${result.slug} ${nextEnabled ? "enabled" : "disabled"}.`, "success");
    await loadAuthGatewayApps(true);
  } catch (error) {
    setToast(error instanceof Error ? error.message : "Failed to update auth app status.", "error");
  }
}

function getValue(form: HTMLFormElement, name: string): string {
  const control = getControl(form, name);
  return control.value.trim();
}

function setValue(form: HTMLFormElement, name: string, value: string): void {
  const control = getControl(form, name);
  control.value = value;
}

function upsertAuthAccount(form: HTMLFormElement): void {
  try {
    const username = getValue(form, "username");
    const email = getValue(form, "email");
    const displayName = getValue(form, "displayName");
    const role = getValue(form, "role");
    const status = getValue(form, "status") as AccountStatus;
    const notes = getValue(form, "notes");
    const now = nowStamp();

    const normalizedStatus: AccountStatus = isAccountStatus(status) ? status : "pending";
    const lastActive = getValue(form, "lastActive") || "Never";

    const existing = getActiveFormAccount();

    if (editingAuthAccountId && existing) {
      const list = state.authGatewayAccounts[state.activeGateway];
      const index = list.findIndex((entry) => entry.id === editingAuthAccountId);
      if (index >= 0) {
        list[index] = {
          ...existing,
          username,
          email,
          displayName,
          role,
          status: normalizedStatus,
          notes,
          lastActive,
          updatedAt: now,
        };
      }
      setToast("Auth account updated.", "success");
    } else {
      state.authGatewayAccounts[state.activeGateway] = [
        {
          id: createId("acct"),
          username,
          email,
          displayName,
          role,
          status: normalizedStatus,
          lastActive,
          notes,
          updatedAt: now,
        },
        ...state.authGatewayAccounts[state.activeGateway],
      ];
      setToast("Auth account created.", "success");
    }

    editingAuthAccountId = null;
    saveState();
    render();
  } catch (error) {
    setToast(error instanceof Error ? error.message : "Could not save account.", "error");
  }
}

function deleteAuthAccount(id: string): void {
  const list = state.authGatewayAccounts[state.activeGateway];
  const next = list.filter((entry) => entry.id !== id);
  if (next.length === list.length) {
    setToast("Account not found.", "error");
    return;
  }

  state.authGatewayAccounts[state.activeGateway] = next;
  if (editingAuthAccountId === id) {
    editingAuthAccountId = null;
  }
  saveState();
  setToast("Auth account deleted.", "success");
  render();
}

function exportState(): string {
  return JSON.stringify(
    {
      ...state,
      _exportedAt: nowStamp(),
    },
    null,
    2,
  );
}

function copyState(): void {
  const content = exportState();
  if (!navigator.clipboard) {
    setToast("Clipboard unavailable in this browser.", "error");
    return;
  }

  navigator.clipboard
    .writeText(content)
    .then(() => {
      setToast("State copied to clipboard.", "success");
    })
    .catch(() => {
      setToast("Failed to copy state.", "error");
    });
}

function resetState(): void {
  Object.assign(state, buildDefaultState());
  editingAuthAccountId = null;
  saveState();
  setToast("State reset to starter seed.", "success");
  render();
}

let desktopFunctionSelectorDismissController: AbortController | null = null;

function clearDesktopFunctionSelectorDismissCapture(): void {
  desktopFunctionSelectorDismissController?.abort();
  desktopFunctionSelectorDismissController = null;
}

function installDesktopFunctionSelectorDismissCapture(wrapper: HTMLDetailsElement): void {
  clearDesktopFunctionSelectorDismissCapture();
  const controller = new AbortController();
  desktopFunctionSelectorDismissController = controller;
  const closeWhenOutside = (event: Event) => {
    const target = getEventElementTarget(event);
    if (wrapper.isConnected && target && wrapper.contains(target)) {
      return;
    }
    clearDesktopFunctionSelectorDismissCapture();
    wrapper.removeAttribute("open");
  };
  document.addEventListener("pointerdown", closeWhenOutside, {
    capture: true,
    signal: controller.signal,
  });
  document.addEventListener("focusin", closeWhenOutside, {
    capture: true,
    signal: controller.signal,
  });
}

function createNav(mode: FunctionNavigationMode): HTMLElement {
  if (mode === "desktop") {
    const activeItem = NAV_ITEMS.find((item) => item.id === state.activeView) ?? NAV_ITEMS[0];
    return createElement("nav", (nav) => {
      nav.className = "function-nav function-nav--desktop";
      nav.append(
        createElement("details", (wrapper) => {
          wrapper.className = "function-selector";
          wrapper.addEventListener("toggle", () => {
            if (wrapper.open) {
              const activeElement = getMfeActiveElement();
              if (activeElement instanceof HTMLElement && !wrapper.contains(activeElement)) {
                activeElement.blur();
              }
              installDesktopFunctionSelectorDismissCapture(wrapper);
            } else {
              clearDesktopFunctionSelectorDismissCapture();
            }
          });
          wrapper.append(
            createElement("summary", (summary) => {
              summary.className = "function-selector__summary";
              summary.setAttribute("aria-label", "Select function");
              // A mouse-opened summary does not need focus. Keeping focus on this
              // top-bar control can make the browser reveal it after a later page
              // mutation, which moves the content back to the top. Keyboard
              // activation still keeps the native details/summary focus behavior.
              summary.addEventListener("mousedown", (event) => {
                event.preventDefault();
              });
              summary.append(
                createElement("span", (label) => {
                  label.className = "function-selector__label";
                  label.textContent = "Function";
                }),
                createElement("span", (value) => {
                  value.className = "function-selector__value";
                  value.textContent = activeItem.label;
                }),
                createElement("span", (indicator) => {
                  indicator.className = "function-selector__indicator";
                  indicator.textContent = "v";
                  indicator.setAttribute("aria-hidden", "true");
                }),
              );
            }),
            createElement("div", (menu) => {
              menu.className = "function-selector__menu";
              menu.setAttribute("role", "menu");
              for (const item of NAV_ITEMS) {
                menu.append(
                  createElement("button", (button) => {
                    button.type = "button";
                    button.className = `function-selector__option${item.id === state.activeView ? " function-selector__option--active" : ""}`;
                    button.dataset.viewId = item.id;
                    button.setAttribute("role", "menuitem");
                    if (item.id === state.activeView) {
                      button.setAttribute("aria-current", "page");
                    }
                    button.textContent = item.label;
                    button.addEventListener("click", () => {
                      wrapper.removeAttribute("open");
                      setView(item.id);
                    });
                  }),
                );
              }
            }),
          );
        }),
      );
    });
  }

  return createElement("nav", (nav) => {
    nav.id = TOUCH_NAV_PORTAL_ID;
    nav.className = "function-nav function-nav--touch";
    for (const item of NAV_ITEMS) {
      const active = item.id === state.activeView;
      nav.append(
        createElement("button", (button) => {
          button.type = "button";
          button.className = `nav-button bottom-nav-item${active ? " nav-button--active" : ""}`;
          button.dataset.viewId = item.id;
          button.setAttribute("aria-pressed", String(active));
          if (active) {
            button.setAttribute("data-active", "true");
          }
          button.title = item.summary;
          button.append(
            createElement("span", (icon) => {
              icon.className = "nav-icon";
              icon.textContent = item.icon;
            }),
            createElement("span", (label) => {
              label.className = "nav-label";
              label.textContent = item.label;
            }),
          );
          button.addEventListener("click", () => {
            setView(item.id);
          });
        }),
      );
    }
  });
}

function removeTouchNavigationPortal(): void {
  const existing = document.getElementById(TOUCH_NAV_PORTAL_ID);
  if (existing) {
    existing.remove();
  }
}

function mountTouchNavigationPortal(navigation: HTMLElement): void {
  removeTouchNavigationPortal();
  document.body.append(navigation);
}

function syncTouchNavigationActiveState(navigation: HTMLElement): void {
  const buttons = navigation.querySelectorAll<HTMLButtonElement>(".nav-button");
  for (const button of buttons) {
    const viewId = button.dataset.viewId;
    const active = viewId === state.activeView;
    button.classList.toggle("nav-button--active", active);
    button.setAttribute("aria-pressed", String(active));
    if (active) {
      button.setAttribute("data-active", "true");
    } else {
      button.removeAttribute("data-active");
    }
  }
}

function syncDesktopNavigationActiveState(navigation: HTMLElement): void {
  const activeItem = NAV_ITEMS.find((item) => item.id === state.activeView) ?? NAV_ITEMS[0];
  const activeLabel = navigation.querySelector<HTMLElement>(".function-selector__value");
  if (activeLabel) {
    activeLabel.textContent = activeItem.label;
  }
  const buttons = navigation.querySelectorAll<HTMLButtonElement>(".function-selector__option");
  for (const button of buttons) {
    const active = button.dataset.viewId === state.activeView;
    button.classList.toggle("function-selector__option--active", active);
    if (active) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  }
}

function createCountBadge(value: number): HTMLElement {
  return createElement("span", (badge) => {
    badge.className = "count-badge";
    badge.textContent = String(value);
  });
}

function formatBillingCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: Math.abs(amount) >= 100 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function formatBillingPercent(value: number): string {
  if (!Number.isFinite(value)) {
    return "0%";
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

function getCloudBillingStatusLabel(status: CloudBillingStatus): string {
  if (status === "over-budget") {
    return "Over budget";
  }
  if (status === "watch") {
    return "Watch";
  }
  if (status === "healthy") {
    return "Healthy";
  }
  return "Unknown";
}

function getCloudBillingStatusChipClass(status: CloudBillingStatus): string {
  if (status === "over-budget") {
    return "chip chip--error";
  }
  if (status === "watch") {
    return "chip chip--warning";
  }
  if (status === "healthy") {
    return "chip chip--success";
  }
  return "chip chip--disabled";
}

function getCloudBillingProviderLabel(provider: CloudBillingProvider, providerLabel = ""): string {
  if (providerLabel) {
    return providerLabel;
  }
  if (provider === "aws") {
    return "AWS";
  }
  if (provider === "azure") {
    return "Azure";
  }
  if (provider === "gcp") {
    return "GCP";
  }
  if (provider === "oci") {
    return "OCI";
  }
  if (provider === "generic") {
    return "Generic";
  }
  return "Other";
}

function createBillingNotice(message: string, tone: "info" | "error" = "info"): HTMLElement {
  return createElement("p", (notice) => {
    notice.className = `billing-page__notice billing-page__notice--${tone}`;
    notice.textContent = message;
  });
}

function createBillingMetricCard(label: string, value: string, detail: string, tone: "neutral" | "success" | "warning" | "error" = "neutral"): HTMLElement {
  return createElement("article", (card) => {
    card.className = `metric-card billing-page__metric billing-page__metric--${tone}`;
    card.append(
      createElement("h3", (heading) => {
        heading.textContent = label;
      }),
      createElement("p", (amount) => {
        amount.textContent = value;
      }),
      createElement("p", (description) => {
        description.className = "section-muted";
        description.textContent = detail;
      }),
    );
  });
}

function handleCloudBillingConfigSubmit(form: HTMLFormElement): void {
  const graphqlEndpoint = asString(getControl(form, "billingGraphqlEndpoint").value, SHELL_GRAPHQL_ENDPOINT_FALLBACK);
  const hasuraActionName = normalizeGraphQLActionName(getControl(form, "billingHasuraActionName").value, "");
  const hasuraActionCandidates = normalizeCloudBillingServices(getControl(form, "billingHasuraActionCandidates").value);
  const services = normalizeCloudBillingServices(getControl(form, "billingServices").value);
  const currency = normalizeCloudBillingCurrency(getControl(form, "billingCurrency").value, cloudBillingConfig.currency);
  const lookbackDays = asPositiveIntegerValue(getControl(form, "billingLookbackDays").value, cloudBillingConfig.lookbackDays);
  const requestTimeoutMs = asPositiveIntegerValue(getControl(form, "billingRequestTimeoutMs").value, cloudBillingConfig.requestTimeoutMs);

  cloudBillingConfig = parseCloudBillingConfigFromSource(
    {
      baseUrl: cloudBillingConfig.baseUrl,
      summaryPath: cloudBillingConfig.summaryPath,
      graphqlEndpoint,
      hasuraActionName,
      hasuraActionCandidates,
      services,
      currency,
      lookbackDays,
      requestTimeoutMs,
      allowLocalFallback: cloudBillingConfig.allowLocalFallback,
    },
    cloudBillingConfig,
  );
  cloudBillingLoaded = false;
  cloudBillingSummary = null;
  persistCloudBillingConfig();
  setToast("Billing configuration saved.", "success");
  void loadCloudBillingSummary(true);
}

function createCloudBillingConfigForm(): HTMLElement {
  return createElement("form", (form) => {
    form.className = "form-card billing-page__config";
    form.innerHTML = `
      <div class="section-title-wrap">
        <h3>Billing Source</h3>
        <p class="section-muted">Hasura action and service IDs used by this view.</p>
      </div>
      <div class="grid-two">
        <label>
          <span>GraphQL endpoint</span>
          <input name="billingGraphqlEndpoint" type="text" value="${escapeHtml(cloudBillingConfig.graphqlEndpoint)}" placeholder="/graphql" />
        </label>
        <label>
          <span>Hasura action</span>
          <input name="billingHasuraActionName" type="text" value="${escapeHtml(cloudBillingConfig.hasuraActionName)}" placeholder="auto" />
        </label>
        <label>
          <span>Action candidates</span>
          <input name="billingHasuraActionCandidates" type="text" value="${escapeHtml(cloudBillingConfig.hasuraActionCandidates.join(","))}" />
        </label>
        <label>
          <span>Currency</span>
          <input name="billingCurrency" type="text" value="${escapeHtml(cloudBillingConfig.currency)}" maxlength="3" />
        </label>
        <label>
          <span>Lookback days</span>
          <input name="billingLookbackDays" type="number" min="1" max="366" value="${cloudBillingConfig.lookbackDays}" />
        </label>
        <label>
          <span>Timeout ms</span>
          <input name="billingRequestTimeoutMs" type="number" min="1000" max="120000" value="${cloudBillingConfig.requestTimeoutMs}" />
        </label>
        <label>
          <span>Tracked service IDs</span>
          <input name="billingServices" type="text" value="${escapeHtml(cloudBillingConfig.services.join(","))}" placeholder="all services" />
        </label>
      </div>
      <div class="inline-actions form-actions">
        <button type="submit">Save</button>
        <button class="secondary" type="button" data-refresh-billing>Refresh</button>
      </div>
    `;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      handleCloudBillingConfigSubmit(form);
    });
    form.querySelector("[data-refresh-billing]")?.addEventListener("click", () => {
      void loadCloudBillingSummary(true);
    });
  });
}

function createCloudBillingProviderRollup(summary: CloudBillingSummary): HTMLElement {
  return createElement("section", (section) => {
    section.className = "billing-page__panel";
    section.append(
      createElement("div", (titleWrap) => {
        titleWrap.className = "section-title-wrap section-title-wrap--inline";
        titleWrap.append(
          createElement("h3", (heading) => {
            heading.textContent = "Provider Rollup";
          }),
          createElement("span", (meta) => {
            meta.className = "section-muted";
            meta.textContent = `${summary.providerTotals.length} provider(s)`;
          }),
        );
      }),
      createElement("div", (grid) => {
        grid.className = "records-grid billing-page__providers";
        for (const providerTotal of summary.providerTotals) {
          grid.append(
            createElement("article", (card) => {
              const budgetUsed = providerTotal.budgetMonthly > 0
                ? Math.min(100, (providerTotal.forecastCost / providerTotal.budgetMonthly) * 100)
                : 0;
              card.className = "record-card billing-page__provider";
              card.style.setProperty("--billing-budget-used", `${budgetUsed}%`);
              card.append(
                createElement("header", (header) => {
                  header.className = "record-card__top";
                  header.append(
                    createElement("h4", (heading) => {
                      heading.textContent = getCloudBillingProviderLabel(providerTotal.provider, providerTotal.providerLabel);
                    }),
                    createElement("span", (chip) => {
                      chip.className = "chip";
                      chip.textContent = `${providerTotal.serviceCount} service(s)`;
                    }),
                  );
                }),
                createElement("div", (meta) => {
                  meta.className = "record-meta";
                  meta.append(
                    createElement("p", (p) => {
                      p.textContent = `MTD ${formatBillingCurrency(providerTotal.monthToDateCost, providerTotal.currency)}`;
                    }),
                    createElement("p", (p) => {
                      p.className = "section-muted";
                      p.textContent = `Forecast ${formatBillingCurrency(providerTotal.forecastCost, providerTotal.currency)}`;
                    }),
                    createElement("p", (p) => {
                      p.className = "section-muted";
                      p.textContent = providerTotal.budgetMonthly > 0
                        ? `Budget ${formatBillingCurrency(providerTotal.budgetMonthly, providerTotal.currency)}`
                        : "No budget configured";
                    }),
                  );
                }),
              );
            }),
          );
        }
      }),
    );
  });
}

function createCloudBillingBreakdown(service: CloudBillingServiceCost): HTMLElement {
  return createElement("div", (breakdown) => {
    breakdown.className = "billing-page__breakdown";
    const items = service.breakdown.length > 0
      ? service.breakdown.slice(0, 4)
      : [{ label: "Total", amount: service.monthToDateCost, currency: service.currency, percent: 100 }];
    for (const item of items) {
      breakdown.append(
        createElement("div", (row) => {
          row.className = "billing-page__breakdown-row";
          row.append(
            createElement("span", (label) => {
              label.textContent = item.label;
            }),
            createElement("span", (amount) => {
              amount.textContent = formatBillingCurrency(item.amount, item.currency);
            }),
          );
        }),
      );
    }
  });
}

function createCloudBillingServicesTable(summary: CloudBillingSummary): HTMLElement {
  return createElement("section", (section) => {
    section.className = "billing-page__panel";
    section.append(
      createElement("div", (titleWrap) => {
        titleWrap.className = "section-title-wrap section-title-wrap--inline";
        titleWrap.append(
          createElement("h3", (heading) => {
            heading.textContent = "Tracked Services";
            heading.append(createCountBadge(summary.services.length));
          }),
          createElement("span", (meta) => {
            meta.className = "section-muted";
            meta.textContent = summary.periodStart && summary.periodEnd
              ? `${summary.periodStart} to ${summary.periodEnd}`
              : "Current billing period";
          }),
        );
      }),
      createElement("div", (tableWrap) => {
        tableWrap.className = "billing-page__table-wrap";
        const table = createElement("table", (tableElement) => {
          tableElement.className = "billing-page__table";
          tableElement.append(
            createElement("thead", (thead) => {
              thead.innerHTML = `
                <tr>
                  <th>Service</th>
                  <th>Provider</th>
                  <th>MTD</th>
                  <th>Forecast</th>
                  <th>Budget</th>
                  <th>Trend</th>
                  <th>Status</th>
                </tr>
              `;
            }),
            createElement("tbody", (tbody) => {
              for (const service of summary.services) {
                tbody.append(
                  createElement("tr", (row) => {
                    row.append(
                      createElement("td", (cell) => {
                        cell.append(
                          createElement("strong", (name) => {
                            name.textContent = service.name;
                          }),
                          createElement("span", (meta) => {
                            meta.className = "section-muted billing-page__service-meta";
                            meta.textContent = [service.environment, service.owner, service.accountRef].filter(Boolean).join(" / ");
                          }),
                          createCloudBillingBreakdown(service),
                        );
                      }),
                      createElement("td", (cell) => {
                        cell.textContent = getCloudBillingProviderLabel(service.provider, service.providerLabel);
                      }),
                      createElement("td", (cell) => {
                        cell.textContent = formatBillingCurrency(service.monthToDateCost, service.currency);
                      }),
                      createElement("td", (cell) => {
                        cell.textContent = formatBillingCurrency(service.forecastCost, service.currency);
                      }),
                      createElement("td", (cell) => {
                        cell.textContent = service.budgetMonthly > 0
                          ? formatBillingCurrency(service.budgetMonthly, service.currency)
                          : "Unset";
                      }),
                      createElement("td", (cell) => {
                        cell.textContent = formatBillingPercent(service.costChangePercent);
                      }),
                      createElement("td", (cell) => {
                        cell.append(
                          createElement("span", (chip) => {
                            chip.className = getCloudBillingStatusChipClass(service.status);
                            chip.textContent = getCloudBillingStatusLabel(service.status);
                          }),
                        );
                      }),
                    );
                  }),
                );
              }
            }),
          );
        });
        tableWrap.append(table);
      }),
    );
  });
}

function createCloudBillingPage(): HTMLElement {
  const summary = cloudBillingSummary;
  const overBudgetCount = summary?.services.filter((service) => service.status === "over-budget").length ?? 0;
  const watchCount = summary?.services.filter((service) => service.status === "watch").length ?? 0;
  const budgetRemaining = summary ? summary.totals.budgetMonthly - summary.totals.forecastCost : 0;
  const budgetTone = overBudgetCount > 0 ? "error" : watchCount > 0 ? "warning" : "success";

  return createElement("section", (section) => {
    section.className = "section-card section-card--compact billing-page";
    section.append(
      createElement("div", (titleWrap) => {
        titleWrap.className = "section-title-wrap section-title-wrap--inline";
        titleWrap.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h2", (heading) => {
                heading.textContent = "Cloud Billing";
              }),
              createElement("p", (description) => {
                description.className = "section-muted";
                description.textContent = "Normalized billing information for configured platform cloud services.";
              }),
            );
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = cloudBillingLoading;
                button.textContent = cloudBillingLoading ? "Refreshing..." : "Refresh";
                button.addEventListener("click", () => {
                  void loadCloudBillingSummary(true);
                });
              }),
            );
          }),
        );
      }),
    );

    if (cloudBillingLoading && !summary) {
      section.append(createLoadingIndicator("Loading cloud billing summary..."));
    }

    if (cloudBillingError) {
      section.append(createBillingNotice(cloudBillingError, "error"));
    }

    if (summary) {
      section.append(
        createElement("div", (grid) => {
          grid.className = "metrics-grid billing-page__summary";
          grid.append(
            createBillingMetricCard(
              "Month to date",
              formatBillingCurrency(summary.totals.monthToDateCost, summary.currency),
              `${summary.services.length} tracked service(s)`,
            ),
            createBillingMetricCard(
              "Forecast",
              formatBillingCurrency(summary.totals.forecastCost, summary.currency),
              `Daily avg ${formatBillingCurrency(summary.totals.dailyAverageCost, summary.currency)}`,
              budgetTone,
            ),
            createBillingMetricCard(
              "Budget remaining",
              formatBillingCurrency(budgetRemaining, summary.currency),
              summary.totals.budgetMonthly > 0
                ? `Budget ${formatBillingCurrency(summary.totals.budgetMonthly, summary.currency)}`
                : "No monthly budget configured",
              budgetRemaining < 0 ? "error" : "success",
            ),
            createBillingMetricCard(
              "Previous month",
              formatBillingCurrency(summary.totals.previousMonthCost, summary.currency),
              `${overBudgetCount} over budget, ${watchCount} on watch`,
              overBudgetCount > 0 ? "error" : watchCount > 0 ? "warning" : "neutral",
            ),
          );
        }),
      );

      for (const warning of summary.warnings) {
        section.append(createBillingNotice(warning, "info"));
      }

      section.append(createCloudBillingProviderRollup(summary), createCloudBillingServicesTable(summary));
    } else if (!cloudBillingLoading) {
      section.append(createBillingNotice("No billing summary has been loaded yet.", "info"));
    }

    section.append(createCloudBillingConfigForm());
  });
}

function getPlatformDeploymentTone(status: PlatformDeploymentStatus): "success" | "error" | "warning" | "pending" {
  if (status === "deployed") {
    return "success";
  }
  if (status === "failed") {
    return "error";
  }
  if (status === "queued" || status === "deploying" || status === "destroying") {
    return "warning";
  }
  return "pending";
}

function canDeletePlatformAppRecord(app: PlatformApp): boolean {
  return app.deployment_status === "destroyed";
}

async function removeCompletedDeletedPlatformApps(): Promise<void> {
  const appsToRemove = platformApps.filter((app) => {
    if (app.deployment_status !== "destroyed") {
      return false;
    }
    const latestOperation = getLatestPlatformOperationForApp(app.id);
    return latestOperation?.operation_type === "delete" && latestOperation.status === "succeeded";
  });

  if (appsToRemove.length === 0) {
    return;
  }

  for (const app of appsToRemove) {
    try {
      await deleteOwnedPlatformAppAuthGatewayRegistrations(app);
      await requestPlatformAction<PlatformDirectusItemResponse>(PLATFORM_DIRECTUS_ACTIONS.deleteApp, {
        path: { id: app.id },
      });
      platformApps = platformApps.filter((entry) => entry.id !== app.id);
      if (editingPlatformAppId === app.id) {
        editingPlatformAppId = null;
      }
      if (selectedPlatformAppDetailId === app.id) {
        selectedPlatformAppDetailId = null;
      }
      if (platformNotificationTargetAppId === app.id) {
        platformNotificationTargetAppId = null;
        platformNotificationTargetOrganizationId = null;
        resetPlatformNotificationTestState();
        clearPlatformNotificationSubscriptionBrowserState("Load subscription stats or browse records for the selected app.");
      }
    } catch (error) {
      console.warn(`Unable to remove completed deleted platform app ${app.app_key}.`, error);
    }
  }
}

function createPlatformChip(label: string, tone: string = ""): HTMLElement {
  return createElement("span", (chip) => {
    chip.className = tone ? `chip chip--${tone}` : "chip";
    chip.textContent = label;
  });
}

function createPlatformSectionTabs<T extends string>(
  tabs: Array<{ id: T; label: string; detail?: string }>,
  activeId: T,
  onSelect: (id: T) => void,
): HTMLElement {
  return createElement("div", (tabsWrap) => {
    tabsWrap.className = "platform-section-tabs";
    tabsWrap.setAttribute("role", "tablist");
    for (const tab of tabs) {
      const active = tab.id === activeId;
      tabsWrap.append(
        createElement("button", (button) => {
          button.type = "button";
          button.className = `platform-section-tabs__tab${active ? " platform-section-tabs__tab--active" : ""}`;
          button.setAttribute("role", "tab");
          button.setAttribute("aria-selected", String(active));
          button.append(
            createElement("span", (label) => {
              label.textContent = tab.label;
            }),
          );
          const detailText = tab.detail;
          if (detailText) {
            button.append(
              createElement("small", (detail) => {
                detail.textContent = detailText;
              }),
            );
          }
          button.addEventListener("click", () => {
            if (!active) {
              onSelect(tab.id);
            }
          });
        }),
      );
    }
  });
}

function formatJsonForForm(value: Record<string, unknown>): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "{}";
  }
}

function getLatestPlatformOperationForApp(appId: string): PlatformAppOperation | null {
  return getPlatformOperationsForApp(appId)[0] ?? null;
}

function getPlatformOperationsForApp(appId: string): PlatformAppOperation[] {
  return platformAppOperations
    .filter((operation) => operation.app_id === appId)
    .sort((left, right) =>
      compareDateStringsByPreference(left.date_created || left.requested_at, right.date_created || right.requested_at)
    );
}

function isPlatformDeploymentOperationType(operationType: PlatformOperationType): boolean {
  return operationType === "create" || operationType === "update" || operationType === "redeploy";
}

function getPlatformOperationTimestampForRecency(operation: PlatformAppOperation): string {
  return operation.finished_at
    || getPlatformOperationLastUpdatedAt(operation)
    || operation.started_at
    || operation.date_updated
    || operation.date_created
    || operation.requested_at
    || "";
}

function comparePlatformOperationsNewestFirst(left: PlatformAppOperation, right: PlatformAppOperation): number {
  const leftTimestamp = getPlatformOperationTimestampForRecency(left);
  const rightTimestamp = getPlatformOperationTimestampForRecency(right);
  if (leftTimestamp === rightTimestamp) {
    return right.id.localeCompare(left.id);
  }
  return rightTimestamp.localeCompare(leftTimestamp);
}

function getLatestSuccessfulPlatformDeploymentOperationForApp(appId: string): PlatformAppOperation | null {
  return platformAppOperations
    .filter((operation) =>
      operation.app_id === appId &&
      operation.status === "succeeded" &&
      isPlatformDeploymentOperationType(operation.operation_type)
    )
    .sort(comparePlatformOperationsNewestFirst)[0] ?? null;
}

function getPlatformStepTimestampForRecency(step: PlatformAppOperationStep): string {
  return step.finished_at
    || step.date_updated
    || step.started_at
    || step.date_created
    || "";
}

function comparePlatformStepsNewestFirst(left: PlatformAppOperationStep, right: PlatformAppOperationStep): number {
  const leftTimestamp = getPlatformStepTimestampForRecency(left);
  const rightTimestamp = getPlatformStepTimestampForRecency(right);
  if (leftTimestamp === rightTimestamp) {
    return right.id.localeCompare(left.id);
  }
  return rightTimestamp.localeCompare(leftTimestamp);
}

function getLatestSuccessfulPlatformDeploymentStepForApp(
  appId: string,
  stepKey: string,
): PlatformAppOperationStep | null {
  const deploymentOperationIds = new Set(
    platformAppOperations
      .filter((operation) =>
        operation.app_id === appId &&
        operation.status === "succeeded" &&
        isPlatformDeploymentOperationType(operation.operation_type)
      )
      .map((operation) => operation.id),
  );
  return platformAppOperationSteps
    .filter((step) =>
      step.app_id === appId &&
      step.step_key === stepKey &&
      step.status === "succeeded" &&
      (deploymentOperationIds.size === 0 || deploymentOperationIds.has(step.operation_id))
    )
    .sort(comparePlatformStepsNewestFirst)[0] ?? null;
}

function getPlatformDeploymentSourceVersionFromRecord(source: Record<string, unknown>): string {
  return firstNonEmptyValue([
    source.source_commit,
    source.sourceCommit,
    source.app_build_commit,
    source.appBuildCommit,
    source.build_commit,
    source.buildCommit,
    source.git_commit,
    source.gitCommit,
    source.commit_sha,
    source.commitSha,
    source.deployed_source_version,
    source.deployedSourceVersion,
    source.source_version,
    source.sourceVersion,
    source.compiled_version,
    source.compiledVersion,
    source.package_version,
    source.packageVersion,
    getNestedString(source, [
      ["source_commit"],
      ["app_build_commit"],
      ["build_commit"],
      ["git_commit"],
      ["commit_sha"],
      ["source", "commit"],
      ["source", "sha"],
      ["source", "version"],
      ["git", "commit"],
      ["app", "commit"],
      ["app", "source_commit"],
      ["build", "commit"],
      ["build", "source_commit"],
      ["build", "version"],
      ["deployment", "source_commit"],
      ["deployment", "app_build_commit"],
      ["deployment", "source_version"],
      ["shell", "source_commit"],
      ["shell", "app_build_commit"],
      ["shell", "source_version"],
      ["shell_app", "source_commit"],
      ["shell_app", "app_build_commit"],
      ["shellApp", "sourceCommit"],
      ["shellApp", "appBuildCommit"],
      ["result", "source_commit"],
      ["result", "app_build_commit"],
    ]),
  ]);
}

function getPlatformDeploymentVersionFromRecord(source: Record<string, unknown>): string {
  return firstNonEmptyValue([
    getPlatformDeploymentSourceVersionFromRecord(source),
    source.deployed_app_version,
    source.deployedAppVersion,
    source.app_build_version,
    source.appBuildVersion,
    source.build_version,
    source.buildVersion,
    source.last_deployed_version,
    source.lastDeployedVersion,
    source.version,
    getNestedString(source, [
      ["app", "build_version"],
      ["app", "buildVersion"],
      ["app", "version"],
      ["build", "version"],
      ["deployment", "app_build_version"],
      ["deployment", "appBuildVersion"],
      ["deployment", "build_version"],
      ["deployment", "version"],
      ["shell", "app_build_version"],
      ["shell", "appBuildVersion"],
      ["shell", "build_version"],
      ["shell", "version"],
      ["shell_app", "app_build_version"],
      ["shell_app", "version"],
      ["shellApp", "appBuildVersion"],
      ["shellApp", "version"],
      ["result", "app_build_version"],
      ["result", "version"],
    ]),
  ]);
}

function getPlatformAppDeployedVersion(app: PlatformApp): string {
  if (app.deployment_status === "not_deployed" || app.deployment_status === "destroyed") {
    return "";
  }
  const appVersion = app.deployed_app_version || getPlatformDeploymentSourceVersionFromRecord(app.config_json);
  if (appVersion) {
    return appVersion;
  }
  const productionStep = getLatestSuccessfulPlatformDeploymentStepForApp(app.id, "prod-deploy");
  const productionVersion = productionStep
    ? getPlatformDeploymentVersionFromRecord(productionStep.result_json)
    : "";
  if (productionVersion) {
    return productionVersion;
  }
  const latestOperation = getLatestSuccessfulPlatformDeploymentOperationForApp(app.id);
  const operationVersion = latestOperation
    ? getPlatformDeploymentVersionFromRecord(latestOperation.result_json)
    : "";
  if (operationVersion || !latestOperation) {
    return operationVersion;
  }
  return [...getPlatformOperationSteps(latestOperation.id)]
    .reverse()
    .map((step) => getPlatformDeploymentVersionFromRecord(step.result_json))
    .find(Boolean) ?? "";
}

function getPlatformAppLastDeployedAt(app: PlatformApp): string | null {
  if (app.deployment_status === "not_deployed" || app.deployment_status === "destroyed") {
    return null;
  }
  if (app.last_deployed_at) {
    return app.last_deployed_at;
  }
  const latestOperation = getLatestSuccessfulPlatformDeploymentOperationForApp(app.id);
  return latestOperation?.finished_at
    || (latestOperation ? getPlatformOperationLastUpdatedAt(latestOperation) : null)
    || null;
}

function formatPlatformAppLastDeployed(app: PlatformApp): string {
  const deployedAt = getPlatformAppLastDeployedAt(app);
  return deployedAt ? formatStamp(deployedAt) : "-";
}

function getPlatformOperationSteps(operationId: string): PlatformAppOperationStep[] {
  return platformAppOperationSteps
    .filter((step) => step.operation_id === operationId)
    .sort((left, right) => {
      const sequenceCompare = left.sequence - right.sequence;
      if (sequenceCompare !== 0) {
        return sequenceCompare;
      }
      return (left.started_at || left.date_created).localeCompare(right.started_at || right.date_created);
    });
}

function getPlatformAppById(appId: string): PlatformApp | null {
  return platformApps.find((app) => app.id === appId) ?? null;
}

function getPlatformOperationLatestStep(operationId: string): PlatformAppOperationStep | null {
  const steps = getPlatformOperationSteps(operationId);
  return [...steps]
    .reverse()
    .find((step) => step.message || step.error_message || step.log_excerpt || Object.keys(step.result_json).length > 0)
    ?? (steps.length > 0 ? steps[steps.length - 1] : null)
    ?? null;
}

function getPlatformOperationLastUpdatedAt(operation: PlatformAppOperation): string | null {
  const latestStep = getPlatformOperationLatestStep(operation.id);
  return latestStep?.date_updated
    || latestStep?.finished_at
    || latestStep?.started_at
    || latestStep?.date_created
    || operation.date_updated
    || operation.finished_at
    || operation.started_at
    || operation.requested_at
    || null;
}

function configurePlatformOperationDetailsState(details: HTMLDetailsElement, key: string, defaultOpen = false): void {
  details.open = platformOperationOpenDetailKeys.has(key) || defaultOpen;
  details.addEventListener("toggle", () => {
    if (details.open) {
      platformOperationOpenDetailKeys.add(key);
      return;
    }
    platformOperationOpenDetailKeys.delete(key);
  });
}

function getPlatformOperationStatusTone(status: PlatformOperationStatus): "success" | "error" | "warning" | "pending" {
  if (status === "succeeded") {
    return "success";
  }
  if (status === "failed") {
    return "error";
  }
  if (status === "canceled") {
    return "pending";
  }
  return "warning";
}

function getPlatformOperationCurrentMessage(operation: PlatformAppOperation): string {
  const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
  const latestStep = [...getPlatformOperationSteps(operation.id)]
    .reverse()
    .find((step) => step.message || step.error_message || step.log_excerpt);
  if (latestStep?.error_message) {
    return latestStep.error_message;
  }
  if (latestStep?.message) {
    return latestStep.message;
  }
  if (operation.error_message) {
    return operation.error_message;
  }
  if (operation.log_excerpt) {
    return operation.log_excerpt;
  }
  if (effectiveStatus === "queued") {
    return "Waiting for the deployment flow to start.";
  }
  if (effectiveStatus === "running") {
    return `Running ${operation.operation_type} through ${operation.execution_provider}.`;
  }
  if (effectiveStatus === "succeeded") {
    return "Operation completed successfully.";
  }
  if (effectiveStatus === "failed") {
    return "Operation failed before a detailed error was recorded.";
  }
  return "Operation was canceled.";
}

function formatPlatformMetaValue(value: unknown): string {
  if (typeof value === "boolean") {
    return value ? "yes" : "no";
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === "string") {
    return redactPlatformOperationText(value.trim());
  }
  return asString(value);
}

function addPlatformMetaItem(
  items: PlatformOperationDetailMetaItem[],
  label: string,
  value: unknown,
  href?: string,
): void {
  const text = formatPlatformMetaValue(value);
  if (!text) {
    return;
  }
  if (items.some((item) => item.label === label && item.value === text)) {
    return;
  }
  items.push({
    label,
    value: text,
    href: href || undefined,
  });
}

function addPlatformNestedMetaItem(
  items: PlatformOperationDetailMetaItem[],
  label: string,
  value: unknown,
): void {
  const record = asRecord(value);
  if (!record) {
    addPlatformMetaItem(items, label, value);
    return;
  }
  const summary = [
    asBooleanValue(record.deleted) === true ? "deleted" : "",
    asBooleanValue(record.already_missing) === true ? "already missing" : "",
    asBooleanValue(record.skipped) === true ? "skipped" : "",
    asString(record.status) || formatPlatformMetaValue(record.status_code),
    asString(record.workspace_name),
    asString(record.slug),
  ].filter(Boolean).join(" | ");
  addPlatformMetaItem(items, label, summary);
}

function collectPlatformOperationMeta(operation: PlatformAppOperation): PlatformOperationDetailMetaItem[] {
  const items: PlatformOperationDetailMetaItem[] = [];
  const result = operation.result_json;
  const steps = getPlatformOperationSteps(operation.id);
  const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
  const currentStep = steps.find((step) => step.status === "running")
    ?? steps.find((step) => step.status === "queued")
    ?? [...steps].reverse().find((step) => Boolean(step.message || step.error_message || step.log_excerpt))
    ?? (steps.length > 0 ? steps[steps.length - 1] : null)
    ?? null;
  const elapsed = formatPlatformOperationDuration(operation.started_at, operation.finished_at);
  addPlatformMetaItem(items, "Operation ID", operation.id);
  addPlatformMetaItem(items, "App", operation.app_label || operation.app_id);
  addPlatformMetaItem(items, "Status", effectiveStatus);
  addPlatformMetaItem(items, "Type", operation.operation_type);
  addPlatformMetaItem(items, "Provider", operation.execution_provider);
  addPlatformMetaItem(items, "Current step", currentStep ? `${currentStep.step_label || currentStep.step_key} | ${currentStep.status}` : "");
  addPlatformMetaItem(items, "Requested", formatStamp(operation.requested_at));
  addPlatformMetaItem(items, "Started", operation.started_at ? formatStamp(operation.started_at) : "");
  addPlatformMetaItem(items, "Finished", operation.finished_at ? formatStamp(operation.finished_at) : "");
  addPlatformMetaItem(items, "Elapsed", elapsed === "-" ? "" : `${elapsed}${effectiveStatus === "running" ? " elapsed" : ""}`);
  addPlatformMetaItem(items, "Workspace", operation.terraform_workspace || result.terraform_workspace);
  addPlatformMetaItem(items, "Terraform run", operation.terraform_run_id || result.terraform_run_id, operation.terraform_run_url || asString(result.terraform_run_url));
  addPlatformMetaItem(items, "Terraform status", result.terraform_run_status);
  addPlatformMetaItem(items, "Flink job", result.flink_job_id);
  addPlatformMetaItem(items, "Prepared topic", result.prepared_topic);
  addPlatformMetaItem(items, "Source ref", result.source_ref);
  addPlatformMetaItem(items, "Source commit", result.source_commit);
  addPlatformMetaItem(items, "Build version", result.app_build_version);
  addPlatformMetaItem(items, "Build timestamp", result.app_build_timestamp);
  addPlatformMetaItem(items, "Production URL", result.production_url);
  addPlatformMetaItem(items, "Preview URL", result.preview_url);
  addPlatformMetaItem(items, "Repository", result.source_repository);
  addPlatformMetaItem(items, "TFC org", result.terraform_cloud_organization);
  addPlatformMetaItem(items, "Config version", result.terraform_configuration_version_id);
  addPlatformNestedMetaItem(items, "Workspace delete", result.terraform_workspace_delete);
  addPlatformNestedMetaItem(items, "Auth gateway delete", result.auth_gateway_delete);
  return items.slice(0, 24);
}

function collectPlatformStepMeta(step: PlatformAppOperationStep): PlatformOperationDetailMetaItem[] {
  const items: PlatformOperationDetailMetaItem[] = [];
  const result = step.result_json;
  addPlatformMetaItem(items, "Step key", step.step_key);
  addPlatformMetaItem(items, "Status", step.status);
  addPlatformMetaItem(items, "Stage", result.stage);
  addPlatformMetaItem(items, "Action", result.action);
  addPlatformMetaItem(items, "Target", result.target);
  addPlatformMetaItem(items, "Mode", result.mode);
  addPlatformMetaItem(items, "Workspace", result.terraform_workspace);
  addPlatformMetaItem(items, "Workspace id", result.terraform_workspace_id);
  addPlatformMetaItem(items, "Terraform run", result.terraform_run_id, asString(result.terraform_run_url));
  addPlatformMetaItem(items, "Terraform status", result.terraform_run_status);
  addPlatformMetaItem(items, "Config version", result.terraform_configuration_version_id);
  addPlatformMetaItem(items, "Source ref", result.source_ref);
  addPlatformMetaItem(items, "Source commit", result.source_commit);
  addPlatformMetaItem(items, "Build version", result.app_build_version);
  addPlatformMetaItem(items, "Build timestamp", result.app_build_timestamp);
  addPlatformMetaItem(items, "Production URL", result.production_url);
  addPlatformMetaItem(items, "Preview URL", result.preview_url);
  addPlatformMetaItem(items, "Repository", result.source_repository);
  addPlatformMetaItem(items, "TFC org", result.terraform_cloud_organization);
  addPlatformMetaItem(items, "Prepared topic", result.prepared_topic);
  addPlatformMetaItem(items, "Flink job", result.flink_job_id);
  addPlatformMetaItem(items, "Flink jar", result.flink_jar_id);
  addPlatformMetaItem(items, "Sequence", result.sequence);
  addPlatformMetaItem(items, "Strategy", result.deployment_strategy);
  addPlatformNestedMetaItem(items, "Workspace delete", result.terraform_workspace_delete);
  addPlatformNestedMetaItem(items, "Auth gateway delete", result.auth_gateway_delete);
  return items.slice(0, 24);
}

function formatPlatformStepDetail(step: PlatformAppOperationStep, operation: PlatformAppOperation): string {
  if (step.error_message) {
    return step.error_message;
  }
  const result = step.result_json;
  const stage = asString(result.stage);
  const terraformRunId = asString(result.terraform_run_id);
  const terraformRunStatus = asString(result.terraform_run_status);
  const workspace = asString(result.terraform_workspace);
  const stageText = stage && stage !== step.message ? stage : "";
  const runText = terraformRunId
    ? `Terraform run ${terraformRunId}${terraformRunStatus ? ` is ${terraformRunStatus}` : ""}.`
    : "";
  const workspaceText = workspace && !step.message.includes(workspace) ? `Workspace ${workspace}.` : "";
  return [
    step.message,
    stageText,
    runText,
    workspaceText,
  ].filter(Boolean).join(" ") || getPlatformOperationCurrentMessage(operation);
}

function getPlatformOperationEventSource(operation: PlatformAppOperation): unknown[] {
  const result = operation.result_json;
  const input = operation.input_json;
  return asArray(result.events)
    .concat(asArray(result.steps))
    .concat(asArray(input.events))
    .concat(asArray(input.steps));
}

function normalizePlatformOperationTimelineStatus(
  value: unknown,
  fallback: PlatformOperationTimelineItem["status"],
): PlatformOperationTimelineItem["status"] {
  const normalized = asString(value).toLowerCase();
  if (normalized === "failed" || normalized === "error") {
    return "failed";
  }
  if (normalized === "succeeded" || normalized === "success" || normalized === "complete" || normalized === "completed") {
    return "succeeded";
  }
  if (normalized === "running" || normalized === "active" || normalized === "started") {
    return "running";
  }
  if (normalized === "pending" || normalized === "queued") {
    return "pending";
  }
  return fallback;
}

function createPlatformOperationTimelineFromEvents(operation: PlatformAppOperation): PlatformOperationTimelineItem[] {
  const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
  return getPlatformOperationEventSource(operation)
    .map((entry): PlatformOperationTimelineItem | null => {
      const record = asRecord(entry);
      if (!record) {
        return null;
      }
      const label = asString(record.label, asString(record.step, asString(record.phase, asString(record.name, "Step"))));
      const detail = asString(record.message, asString(record.detail, asString(record.status_message, "")));
      return {
        key: asString(record.key, asString(record.step, asString(record.phase, label))),
        label,
        detail: detail || label,
        status: normalizePlatformOperationTimelineStatus(record.status, effectiveStatus === "failed" ? "failed" : "running"),
        timestamp: asString(record.timestamp, asString(record.time, asString(record.date_created))) || null,
      };
    })
    .filter((entry): entry is PlatformOperationTimelineItem => entry !== null);
}

function createPlatformOperationTimelineFromSteps(operation: PlatformAppOperation): PlatformOperationTimelineItem[] {
  const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
  return getPlatformOperationSteps(operation.id).map((step) => ({
    key: step.step_key || step.id,
    label: step.step_label || step.step_key || "Step",
    detail: formatPlatformStepDetail(step, operation),
    status: normalizePlatformOperationTimelineStatus(step.status, effectiveStatus === "failed" ? "failed" : "running"),
    timestamp: step.started_at || step.date_created,
    finishedAt: step.finished_at,
    durationMs: step.duration_ms,
    meta: collectPlatformStepMeta(step),
    result_json: step.result_json,
    error_message: step.error_message,
    log_excerpt: step.log_excerpt,
  }));
}

function createDerivedPlatformOperationTimeline(operation: PlatformAppOperation): PlatformOperationTimelineItem[] {
  const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
  const isDone = effectiveStatus === "succeeded" || effectiveStatus === "failed" || effectiveStatus === "canceled";
  const failed = effectiveStatus === "failed";
  const timeline: PlatformOperationTimelineItem[] = [
    {
      label: "Queued",
      detail: `${operation.operation_type} requested for ${operation.app_label || operation.app_id}.`,
      status: "succeeded",
      timestamp: operation.requested_at,
    },
    {
      label: "Flow started",
      detail: operation.started_at ? "NiFi accepted the operation and started execution." : "Waiting for NiFi to start execution.",
      status: operation.started_at ? "succeeded" : "pending",
      timestamp: operation.started_at,
    },
  ];

  if (operation.terraform_workspace || operation.terraform_run_id || operation.terraform_run_url) {
    timeline.push({
      label: "Terraform Cloud",
      detail: [
        operation.terraform_workspace ? `Workspace ${operation.terraform_workspace}` : "",
        operation.terraform_run_id ? `Run ${operation.terraform_run_id}` : "",
      ].filter(Boolean).join(" | ") || "Terraform Cloud run metadata is being collected.",
      status: failed ? "failed" : isDone ? "succeeded" : "running",
      timestamp: operation.date_updated || operation.started_at,
    });
  } else {
    timeline.push({
      label: "Execution",
      detail: getPlatformOperationCurrentMessage(operation),
      status: failed ? "failed" : isDone ? "succeeded" : "running",
      timestamp: operation.date_updated || operation.started_at,
    });
  }

  timeline.push({
    label: "Finished",
    detail: getPlatformOperationCurrentMessage(operation),
    status: failed ? "failed" : effectiveStatus === "succeeded" ? "succeeded" : effectiveStatus === "canceled" ? "failed" : "pending",
    timestamp: operation.finished_at,
  });

  return timeline;
}

function getPlatformOperationTimeline(operation: PlatformAppOperation): PlatformOperationTimelineItem[] {
  const stepTimeline = createPlatformOperationTimelineFromSteps(operation);
  if (stepTimeline.length > 0) {
    return stepTimeline;
  }
  const eventTimeline = createPlatformOperationTimelineFromEvents(operation);
  return eventTimeline.length > 0 ? eventTimeline : createDerivedPlatformOperationTimeline(operation);
}

function redactPlatformOperationJson(value: unknown, key = ""): unknown {
  if (/token|secret|password|credential|private[_-]?key/i.test(key)) {
    return "[redacted]";
  }
  if (Array.isArray(value)) {
    return value.map((entry) => redactPlatformOperationJson(entry));
  }
  const record = asRecord(value);
  if (record) {
    return Object.fromEntries(Object.entries(record).map(([entryKey, entryValue]) => [
      entryKey,
      redactPlatformOperationJson(entryValue, entryKey),
    ]));
  }
  return value;
}

function redactPlatformOperationText(value: string): string {
  return value
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [redacted]")
    .replace(/([?&](?:token|access_token|refresh_token|key|secret)=)[^&\s]+/gi, "$1[redacted]")
    .replace(/((?:token|secret|password|credential|private[_-]?key)\s*[=:]\s*)[^\s,;]+/gi, "$1[redacted]");
}

function formatPlatformOperationJson(value: Record<string, unknown>, maxLength = 12_000): string {
  if (Object.keys(value).length === 0) {
    return "";
  }
  const serialized = JSON.stringify(redactPlatformOperationJson(value), null, 2);
  return serialized.length > maxLength ? `${serialized.slice(0, maxLength)}\n...` : serialized;
}

function formatPlatformStamp(value: string | null | undefined): string {
  return value ? formatStamp(value) : "-";
}

function formatPlatformOperationDuration(startedAt: string | null, finishedAt: string | null): string {
  if (!startedAt) {
    return "-";
  }
  const start = Date.parse(startedAt);
  const end = finishedAt ? Date.parse(finishedAt) : Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return "-";
  }
  return formatRuntimeDuration(end - start);
}

function createPlatformOperationFact(label: string, value: string, href = ""): HTMLElement {
  return createElement("div", (fact) => {
    fact.className = "platform-operation-detail__fact";
    fact.append(
      createElement("span", (span) => {
        span.textContent = label;
      }),
    );
    if (href) {
      fact.append(
        createElement("a", (link) => {
          link.href = href;
          link.target = "_blank";
          link.rel = "noreferrer";
          link.textContent = value || href;
        }),
      );
      return;
    }
    fact.append(
      createElement("strong", (strong) => {
        strong.textContent = value || "-";
      }),
    );
  });
}

function createPlatformOperationFacts(operation: PlatformAppOperation): HTMLElement {
  const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
  return createElement("div", (facts) => {
    facts.className = "platform-operation-detail__facts";
    facts.append(
      createPlatformOperationFact("Operation ID", operation.id),
      createPlatformOperationFact("App", operation.app_label || operation.app_id),
      createPlatformOperationFact("Status", effectiveStatus),
      createPlatformOperationFact("Elapsed", formatPlatformOperationDuration(operation.started_at, operation.finished_at)),
    );
  });
}

function createPlatformOperationDiagnosticDetails(operation: PlatformAppOperation): HTMLDetailsElement | null {
  const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
  const resultJson = formatPlatformOperationJson(operation.result_json);
  const inputJson = formatPlatformOperationJson(operation.input_json);
  const diagnostics = [
    operation.error_message ? `Error\n${redactPlatformOperationText(operation.error_message)}` : "",
    operation.log_excerpt ? `Log\n${redactPlatformOperationText(operation.log_excerpt)}` : "",
    resultJson ? `Result\n${resultJson}` : "",
    inputJson ? `Input\n${inputJson}` : "",
  ].filter(Boolean).join("\n\n");

  if (!diagnostics) {
    return null;
  }

  return createElement("details", (details) => {
    details.className = "platform-operation-detail__json";
    const key = `operation:${operation.id}:payload`;
    details.dataset.platformDetailsKey = key;
    configurePlatformOperationDetailsState(details, key, effectiveStatus === "failed" || effectiveStatus === "running");
    details.append(
      createElement("summary", (summary) => {
        summary.textContent = effectiveStatus === "failed"
          ? "Operation error and payload"
          : effectiveStatus === "running"
            ? "Live operation payload"
            : "Operation payload";
      }),
      createElement("pre", (pre) => {
        pre.textContent = diagnostics;
      }),
    );
  });
}

function createPlatformStepDiagnosticDetails(step: PlatformAppOperationStep): HTMLDetailsElement | null {
  const resultJson = formatPlatformOperationJson(step.result_json);
  const diagnostics = [
    step.error_message ? `Error\n${redactPlatformOperationText(step.error_message)}` : "",
    step.log_excerpt ? `Log\n${redactPlatformOperationText(step.log_excerpt)}` : "",
    resultJson ? `Result\n${resultJson}` : "",
  ].filter(Boolean).join("\n\n");

  if (!diagnostics) {
    return null;
  }

  return createElement("details", (details) => {
    details.className = "platform-operation-detail__json platform-operation-detail__json--step";
    const key = `operation-step:${step.id}:payload`;
    details.dataset.platformDetailsKey = key;
    configurePlatformOperationDetailsState(details, key, step.status === "failed" || step.status === "running");
    details.append(
      createElement("summary", (summary) => {
        summary.textContent = step.status === "failed"
          ? "Step error and payload"
          : step.status === "running"
            ? "Live step payload"
            : "Step payload";
      }),
      createElement("pre", (pre) => {
        pre.textContent = diagnostics;
      }),
    );
  });
}

function getPlatformStepPrimaryTimestamp(step: PlatformAppOperationStep): { label: string; value: string } | null {
  if (step.finished_at) {
    return { label: "Finished", value: step.finished_at };
  }
  if (step.started_at) {
    return { label: "Started", value: step.started_at };
  }
  if (step.date_updated) {
    return { label: "Updated", value: step.date_updated };
  }
  if (step.date_created) {
    return { label: "Recorded", value: step.date_created };
  }
  return null;
}

function createPlatformOperationStepDetails(operation: PlatformAppOperation): HTMLElement {
  const steps = getPlatformOperationSteps(operation.id);
  return createElement("section", (section) => {
    section.className = "platform-operation-step-details";
    section.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap";
        header.append(
          createElement("h5", (h5) => {
            h5.textContent = "Step details";
          }),
          createElement("p", (p) => {
            p.className = "section-muted";
            p.textContent = steps.length > 0
              ? `${steps.length} detailed step${steps.length === 1 ? "" : "s"} recorded for this operation.`
              : "No step detail rows have been recorded yet.";
          }),
        );
      }),
    );

    if (steps.length === 0) {
      return;
    }

    section.append(
      createElement("div", (list) => {
        list.className = "platform-operation-step-details__list";
        steps.forEach((step) => {
          const diagnosticDetails = createPlatformStepDiagnosticDetails(step);
          const timestamp = getPlatformStepPrimaryTimestamp(step);
          list.append(
            createElement("details", (details) => {
              details.className = `platform-operation-step-details__entry platform-operation-step-details__entry--${step.status}`;
              const key = `operation-step:${step.id}:detail`;
              details.dataset.platformDetailsKey = key;
              configurePlatformOperationDetailsState(
                details,
                key,
                step.status === "running" || step.status === "failed",
              );
              details.append(
                createElement("summary", (summary) => {
                  summary.append(
                    createElement("span", (span) => {
                      span.className = "platform-operation-step-details__summary-copy";
                      span.append(
                        createElement("span", (label) => {
                          label.className = "platform-operation-step-details__summary-label";
                          label.textContent = `${step.step_label || step.step_key} | ${step.step_key}`;
                        }),
                      );
                      if (timestamp) {
                        span.append(
                          createElement("time", (time) => {
                            time.className = "platform-operation-step-details__summary-time";
                            time.dateTime = timestamp.value;
                            time.textContent = `${timestamp.label} ${formatStamp(timestamp.value)}`;
                          }),
                        );
                        return;
                      }
                      span.append(
                        createElement("span", (meta) => {
                          meta.className = "platform-operation-step-details__summary-time";
                          meta.textContent = "Timestamp pending";
                        }),
                      );
                    }),
                    createPlatformChip(step.status, getPlatformOperationStatusTone(step.status)),
                  );
                }),
                createElement("div", (facts) => {
                  facts.className = "platform-operation-detail__facts platform-operation-detail__facts--step";
                  facts.append(
                    createPlatformOperationFact("Step ID", step.id),
                    createPlatformOperationFact("Sequence", String(step.sequence)),
                    createPlatformOperationFact("Started", formatPlatformStamp(step.started_at)),
                    createPlatformOperationFact("Finished", formatPlatformStamp(step.finished_at)),
                    createPlatformOperationFact("Duration", formatRuntimeDuration(step.duration_ms)),
                    createPlatformOperationFact("Recorded", formatPlatformStamp(step.date_created)),
                    createPlatformOperationFact("Updated", formatPlatformStamp(step.date_updated || step.date_created)),
                  );
                }),
              );
              if (step.message || step.error_message) {
                details.append(
                  createElement("p", (p) => {
                    p.className = step.error_message ? "platform-operation-step-details__message platform-operation-step-details__message--error" : "platform-operation-step-details__message";
                    p.textContent = redactPlatformOperationText(step.error_message || step.message);
                  }),
                );
              }
              const stepMeta = collectPlatformStepMeta(step);
              if (stepMeta.length > 0) {
                details.append(createPlatformOperationMetaGrid(stepMeta, "platform-operation-detail__meta-grid platform-operation-detail__meta-grid--step"));
              }
              if (diagnosticDetails) {
                configurePlatformOperationDetailsState(
                  diagnosticDetails,
                  `operation-step:${step.id}:payload`,
                  step.status === "failed" || step.status === "running",
                );
                details.append(diagnosticDetails);
              }
            }),
          );
        });
      }),
    );
  });
}

function createPlatformOperationTimeline(operation: PlatformAppOperation): HTMLElement {
  return createElement("ol", (list) => {
    list.className = "platform-operation-timeline";
    for (const item of getPlatformOperationTimeline(operation)) {
      list.append(
        createElement("li", (entry) => {
          entry.className = `platform-operation-timeline__item platform-operation-timeline__item--${item.status}`;
          entry.append(
            createElement("span", (marker) => {
              marker.className = "platform-operation-timeline__marker";
              marker.setAttribute("aria-hidden", "true");
            }),
            createElement("div", (copy) => {
              copy.className = "platform-operation-timeline__copy";
              copy.append(
                createElement("strong", (strong) => {
                  strong.textContent = item.label;
                }),
                createElement("p", (p) => {
                  p.textContent = item.detail;
                }),
              );
              if (item.timestamp) {
                const timestamp = item.timestamp;
                copy.append(
                  createElement("time", (time) => {
                    time.dateTime = timestamp;
                    time.textContent = formatStamp(timestamp);
                  }),
                );
              }
              if (item.finishedAt || item.durationMs !== undefined) {
                copy.append(
                  createElement("p", (p) => {
                    p.className = "platform-operation-timeline__meta";
                    p.textContent = [
                      item.finishedAt ? `Finished ${formatStamp(item.finishedAt)}` : "",
                      item.durationMs !== undefined && item.durationMs !== null ? `Duration ${formatRuntimeDuration(item.durationMs)}` : "",
                    ].filter(Boolean).join(" | ");
                  }),
                );
              }
              if (item.meta && item.meta.length > 0) {
                copy.append(createPlatformOperationMetaGrid(item.meta, "platform-operation-timeline__detail-grid"));
              }
              const resultJson = item.result_json ? formatPlatformOperationJson(item.result_json) : "";
              const failureLog = [
                item.error_message ? `Error\n${redactPlatformOperationText(item.error_message)}` : "",
                item.log_excerpt ? `Log\n${redactPlatformOperationText(item.log_excerpt)}` : "",
              ].filter(Boolean).join("\n\n");
              if (resultJson || failureLog) {
                copy.append(
                  createElement("details", (details) => {
                    details.className = "platform-operation-detail__json platform-operation-detail__json--step";
                    const key = `operation:${operation.id}:step:${item.key || item.label}:payload`;
                    details.dataset.platformDetailsKey = key;
                    configurePlatformOperationDetailsState(
                      details,
                      key,
                      item.status === "failed" || item.status === "running",
                    );
                    details.append(
                      createElement("summary", (summary) => {
                        summary.textContent = item.status === "failed"
                          ? "Failure log"
                          : item.status === "running"
                            ? "Live step result"
                            : "Step result";
                      }),
                      createElement("pre", (pre) => {
                        pre.textContent = [
                          failureLog,
                          resultJson ? `Result\n${resultJson}` : "",
                        ].filter(Boolean).join("\n\n");
                      }),
                    );
                  }),
                );
              }
            }),
          );
        }),
      );
    }
  });
}

function createPlatformOperationMetaGrid(
  items: PlatformOperationDetailMetaItem[],
  className = "platform-operation-detail__meta-grid",
): HTMLElement {
  return createElement("dl", (list) => {
    list.className = className;
    for (const item of items) {
      list.append(
        createElement("div", (entry) => {
          entry.append(
            createElement("dt", (term) => {
              term.textContent = item.label;
            }),
            createElement("dd", (description) => {
              if (item.href) {
                description.append(
                  createElement("a", (link) => {
                    link.href = item.href || "#";
                    link.target = "_blank";
                    link.rel = "noreferrer";
                    link.textContent = item.value;
                  }),
                );
              } else {
                description.textContent = item.value;
              }
            }),
          );
        }),
      );
    }
  });
}

function createPlatformOperationDetailBlock(operation: PlatformAppOperation, compact = false): HTMLElement {
  const operationDiagnostics = createPlatformOperationDiagnosticDetails(operation);
  const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
  return createElement("div", (block) => {
    const operationMeta = collectPlatformOperationMeta(operation);
    block.className = `platform-operation-detail${compact ? " platform-operation-detail--compact" : ""}`;
    block.append(
      createElement("div", (header) => {
        header.className = "platform-operation-detail__header";
        header.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("strong", (strong) => {
                strong.textContent = compact ? `Current ${operation.operation_type}` : "Status details";
              }),
              createElement("p", (p) => {
                p.textContent = getPlatformOperationCurrentMessage(operation);
              }),
            );
          }),
          createPlatformChip(effectiveStatus, getPlatformOperationStatusTone(effectiveStatus)),
        );
      }),
      createPlatformOperationFacts(operation),
      operationMeta.length > 0 ? createPlatformOperationMetaGrid(operationMeta) : document.createTextNode(""),
      createPlatformOperationTimeline(operation),
    );

    if (!compact) {
      if (operationDiagnostics) {
        block.append(operationDiagnostics);
      }
      block.append(createPlatformOperationStepDetails(operation));
    }
  });
}

function createPlatformManagementActivityPanel(operations: PlatformAppOperation[]): HTMLElement {
  const sortedOperations = [...operations].sort((left, right) => {
    const leftUpdated = getPlatformOperationLastUpdatedAt(left) || left.date_created || left.requested_at;
    const rightUpdated = getPlatformOperationLastUpdatedAt(right) || right.date_created || right.requested_at;
    return compareDateStringsByPreference(leftUpdated, rightUpdated);
  });

  return createElement("section", (panel) => {
    panel.className = "organization-activity-panel";
    panel.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap";
        header.append(
          createElement("h3", (h3) => {
            h3.textContent = "Active deployment details";
            h3.append(createCountBadge(sortedOperations.length));
          }),
          createElement("p", (p) => {
            p.className = "section-muted";
            p.textContent = platformManagementRefreshing
              ? "Refreshing operation details from Directus..."
              : "Polling operation detail rows while deployment work is active.";
          }),
        );
      }),
      createElement("div", (list) => {
        list.className = "organization-activity-panel__list";
        for (const operation of sortedOperations) {
          const app = getPlatformAppById(operation.app_id);
          const steps = getPlatformOperationSteps(operation.id);
          const latestStep = getPlatformOperationLatestStep(operation.id);
          list.append(
            createElement("article", (entry) => {
              entry.className = "organization-activity-panel__entry";
              entry.append(
                createElement("div", (summary) => {
                  summary.className = "organization-activity-panel__summary";
                  summary.append(
                    createElement("div", (copy) => {
                      copy.append(
                        createElement("strong", (strong) => {
                          strong.textContent = app
                            ? `${app.keycloak_realm}/${app.app_key}`
                            : operation.app_label || operation.app_id;
                        }),
                        createElement("p", (p) => {
                          p.textContent = latestStep
                            ? `${latestStep.step_label || latestStep.step_key}: ${latestStep.error_message || latestStep.message || latestStep.status}`
                            : getPlatformOperationCurrentMessage(operation);
                        }),
                      );
                    }),
                    createElement("div", (chips) => {
                      const effectiveStatus = getPlatformOperationEffectiveStatus(operation);
                      chips.className = "inline-actions";
                      chips.append(
                        createPlatformChip(operation.operation_type),
                        createPlatformChip(effectiveStatus, getPlatformOperationStatusTone(effectiveStatus)),
                        createPlatformChip(`${steps.length} step${steps.length === 1 ? "" : "s"}`, steps.length > 0 ? "success" : "pending"),
                      );
                      if (app && isPlatformOperationActive(operation)) {
                        chips.append(
                          createElement("button", (button) => {
                            button.type = "button";
                            button.className = "danger";
                            button.disabled = Boolean(platformOperationInFlightKey);
                            button.textContent = platformOperationInFlightKey?.startsWith(`cancel:${operation.id}:`)
                              ? "Canceling..."
                              : operation.operation_type === "update" || operation.operation_type === "redeploy"
                                ? "Cancel update"
                                : "Cancel operation";
                            button.title = "Stop this operation and release the deployment lock.";
                            button.addEventListener("click", () => {
                              openPlatformAppConfirmationDialog(app, "cancel", undefined, operation.id);
                            });
                          }),
                        );
                      }
                    }),
                  );
                }),
                createPlatformOperationDetailBlock(operation, true),
              );
            }),
          );
        }
      }),
    );
  });
}

function getPlatformNotificationTestStatusLabel(): string {
  switch (platformNotificationTestStatus) {
    case "checking":
      return "checking";
    case "ready":
      return "ready";
    case "unavailable":
      return "not ready";
    case "sending":
      return "sending";
    case "sent":
      return "queued";
    case "error":
      return "error";
    default:
      return "not checked";
  }
}

function getPlatformNotificationTestStatusTone(): string {
  switch (platformNotificationTestStatus) {
    case "ready":
    case "sent":
      return "success";
    case "checking":
    case "sending":
      return "warning";
    case "unavailable":
      return "pending";
    case "error":
      return "error";
    default:
      return "";
  }
}

function formatPlatformNotificationInteger(value: number): string {
  return Math.max(0, Math.floor(value)).toLocaleString();
}

function formatPlatformNotificationMatchingCount(value: number, exact: boolean): string {
  const formatted = formatPlatformNotificationInteger(value);
  return exact ? formatted : `${formatted}+`;
}

function formatPlatformNotificationDateTime(value: string): string {
  return value ? formatStamp(value) : "Unset";
}

function formatPlatformNotificationMapCounts(values: Record<string, number>, limit = 5): string {
  const entries = Object.entries(values)
    .filter(([, count]) => count > 0)
    .sort(([leftKey, leftCount], [rightKey, rightCount]) => rightCount - leftCount || leftKey.localeCompare(rightKey))
    .slice(0, limit);
  if (entries.length === 0) {
    return "No data";
  }
  return entries
    .map(([key, count]) => `${key || "unknown"}: ${formatPlatformNotificationInteger(count)}`)
    .join(", ");
}

function getPlatformNotificationSubscriptionStatusTone(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === "active" || normalized === "registered") {
    return "success";
  }
  if (
    normalized.includes("missing") ||
    normalized.includes("error") ||
    normalized.includes("failed") ||
    normalized.includes("invalid") ||
    normalized === "denied"
  ) {
    return "error";
  }
  if (normalized.includes("expired") || normalized.includes("stale") || normalized.includes("superseded")) {
    return "warning";
  }
  if (normalized === "disabled" || normalized === "inactive") {
    return "pending";
  }
  return normalized ? "" : "pending";
}

function getPlatformNotificationSubscriptionPermissionTone(permission: string): string {
  const normalized = permission.toLowerCase();
  if (normalized === "granted") {
    return "success";
  }
  if (normalized === "denied") {
    return "error";
  }
  if (normalized === "default" || normalized === "unsupported") {
    return "pending";
  }
  return "";
}

function createPlatformNotificationSubscriptionMetric(
  label: string,
  value: string,
  detail: string,
  tone: "neutral" | "success" | "warning" | "error" = "neutral",
): HTMLElement {
  return createElement("article", (card) => {
    card.className = `metric-card platform-notifications-subscriptions__metric platform-notifications-subscriptions__metric--${tone}`;
    card.append(
      createElement("h3", (heading) => {
        heading.textContent = label;
      }),
      createElement("p", (amount) => {
        amount.textContent = value;
      }),
      createElement("p", (description) => {
        description.className = "section-muted";
        description.textContent = detail;
      }),
    );
  });
}

function createPlatformNotificationSubscriptionStatsView(stats: PlatformNotificationSubscriptionStats): HTMLElement {
  return createElement("div", (container) => {
    container.className = "platform-notifications-subscriptions__stats";
    container.dataset.mfeScrollAnchor = "notifications-subscription-stats";
    container.append(
      createPlatformNotificationSubscriptionMetric(
        "Total records",
        formatPlatformNotificationInteger(stats.total_records),
        `${formatPlatformNotificationInteger(stats.scanned_records)} scanned`,
      ),
      createPlatformNotificationSubscriptionMetric(
        "Matching",
        formatPlatformNotificationMatchingCount(stats.matching_records, stats.matching_records_exact),
        stats.scan_truncated ? `Scan capped at ${formatPlatformNotificationInteger(stats.scan_limit)}` : "Exact for the current filters",
        stats.scan_truncated ? "warning" : "neutral",
      ),
      createPlatformNotificationSubscriptionMetric(
        "Unique names",
        formatPlatformNotificationInteger(stats.unique_display_names),
        `${formatPlatformNotificationInteger(stats.unique_browser_installations)} browser installation(s)`,
      ),
      createPlatformNotificationSubscriptionMetric(
        "Persistent links",
        formatPlatformNotificationInteger(stats.persistent_counts.persistent),
        `${formatPlatformNotificationInteger(stats.persistent_counts.non_persistent)} non-persistent, ${formatPlatformNotificationInteger(stats.persistent_counts.unknown)} unknown`,
      ),
      createPlatformNotificationSubscriptionMetric(
        "Statuses",
        formatPlatformNotificationMapCounts(stats.status_counts),
        "Top status values",
      ),
      createPlatformNotificationSubscriptionMetric(
        "Permissions",
        formatPlatformNotificationMapCounts(stats.permission_counts),
        "Top browser permission values",
      ),
      createPlatformNotificationSubscriptionMetric(
        "Sources",
        formatPlatformNotificationMapCounts(stats.source_counts),
        "Top source values",
      ),
      createPlatformNotificationSubscriptionMetric(
        "Date buckets",
        formatPlatformNotificationMapCounts(stats.date_buckets),
        "Top buckets for the selected date field",
      ),
    );
  });
}

function selectPlatformNotificationBrowserSubscription(result: PlatformNotificationBrowserSubscriptionBrowseResult): void {
  platformNotificationTestTargetType = "browser_subscription";
  platformNotificationTestBrowserSubscriptionId = result.id;
  platformNotificationTestUserTarget = result.user_email || result.user_id || result.display_name || result.browser_installation_id;
  platformNotificationsPanel = "test";
  platformNotificationSubscriptionSearchMessage = `Selected ${result.id}.`;
  platformNotificationTestMessage = `Selected ${result.display_name || result.user_email || result.browser_installation_id || result.id} for the browser notification test.`;
  render();
}

function createPlatformNotificationSubscriptionTextBlock(primary: string, secondary: string, extra = ""): HTMLElement {
  return createElement("div", (block) => {
    block.className = "platform-notifications-subscriptions__text-block";
    block.append(
      createElement("strong", (label) => {
        label.textContent = primary;
      }),
    );
    if (secondary) {
      block.append(
        createElement("span", (meta) => {
          meta.className = "section-muted platform-notifications-subscriptions__mono";
          meta.textContent = secondary;
        }),
      );
    }
    if (extra) {
      block.append(
        createElement("span", (meta) => {
          meta.className = "section-muted";
          meta.textContent = extra;
        }),
      );
    }
  });
}

function createPlatformNotificationSubscriptionFlags(result: PlatformNotificationBrowserSubscriptionBrowseResult): HTMLElement {
  return createElement("div", (flags) => {
    flags.className = "platform-notifications-subscriptions__flags";
    flags.append(
      createPlatformChip(result.persistent === true ? "persistent" : result.persistent === false ? "non-persistent" : "persistent unknown"),
      createPlatformChip(result.has_endpoint ? "endpoint" : "no endpoint", result.has_endpoint ? "success" : "warning"),
    );
    if (result.fallback_required === true) {
      flags.append(createPlatformChip("fallback required", "warning"));
    }
    if (result.disabled_by_user === true) {
      flags.append(createPlatformChip("disabled by user", "error"));
    }
    if (result.fallback_channels.length > 0) {
      flags.append(createPlatformChip(`fallback ${result.fallback_channels.join(",")}`));
    }
  });
}

function createPlatformNotificationSubscriptionResultCard(result: PlatformNotificationBrowserSubscriptionBrowseResult): HTMLElement {
  const linkDisplayName = asString(result.notification_link?.display_name);
  const owner = result.display_name || linkDisplayName || result.user_email || result.user_id || "Unnamed browser";
  const actionDisabled = !result.id || result.status !== "active" || !result.has_endpoint;
  const selected = result.id === platformNotificationTestBrowserSubscriptionId;
  return createElement("article", (card) => {
    card.className = `platform-notifications-subscriptions__result-card${selected ? " platform-notifications-subscriptions__result-card--selected" : ""}`;
    card.dataset.mfeScrollAnchor = `notifications-subscription-${result.id}`;
    card.append(
      createElement("div", (header) => {
        header.className = "platform-notifications-subscriptions__result-header";
        header.append(
          createPlatformNotificationSubscriptionTextBlock(
            owner,
            result.user_email || result.user_id || result.id,
            result.source || "Unknown source",
          ),
          createElement("div", (statusList) => {
            statusList.className = "platform-notifications-subscriptions__status-list";
            statusList.append(
              createPlatformChip(result.status || "status unknown", getPlatformNotificationSubscriptionStatusTone(result.status)),
              createPlatformChip(result.permission || "permission unknown", getPlatformNotificationSubscriptionPermissionTone(result.permission)),
            );
            if (result.registration_status) {
              statusList.append(createPlatformChip(result.registration_status));
            }
          }),
        );
      }),
      createElement("div", (summary) => {
        summary.className = "platform-notifications-subscriptions__result-grid";
        summary.append(
          createPlatformNotificationSubscriptionTextBlock(
            "Browser",
            result.browser_installation_id || "No browser installation",
            result.endpoint_hash_prefix ? `endpoint ${result.endpoint_hash_prefix}` : "",
          ),
          createPlatformNotificationSubscriptionTextBlock(
            "Last seen",
            formatPlatformNotificationDateTime(result.last_seen_at),
            result.date_updated ? `updated ${formatPlatformNotificationDateTime(result.date_updated)}` : "",
          ),
          createPlatformNotificationSubscriptionTextBlock(
            "App",
            result.organization_id ? `org ${result.organization_id}` : "organization missing",
            result.app_id ? `app ${result.app_id}` : "",
          ),
        );
      }),
      createPlatformNotificationSubscriptionFlags(result),
      createElement("details", (details) => {
        details.className = "platform-notifications-subscriptions__record-details";
        details.append(
          createElement("summary", (summary) => {
            summary.textContent = "Record details";
          }),
          createElement("div", (body) => {
            body.className = "platform-notifications-subscriptions__record-details-body";
            body.append(
              createPlatformNotificationSubscriptionTextBlock("Subscription ID", result.id, ""),
              createPlatformNotificationSubscriptionTextBlock("Browser installation ID", result.browser_installation_id || "-", ""),
              createPlatformNotificationSubscriptionTextBlock("Endpoint hash", result.endpoint_hash_prefix || "-", ""),
              createPlatformNotificationSubscriptionTextBlock("Created", formatPlatformNotificationDateTime(result.date_created), ""),
              createPlatformNotificationSubscriptionTextBlock("Updated", formatPlatformNotificationDateTime(result.date_updated), ""),
              createPlatformNotificationSubscriptionTextBlock("Expires", formatPlatformNotificationDateTime(result.expiration_time), ""),
            );
          }),
        );
      }),
      createElement("div", (actions) => {
        actions.className = "inline-actions platform-notifications-subscriptions__result-actions";
        actions.append(
          createElement("button", (button) => {
            button.type = "button";
            button.className = "secondary platform-notifications-subscriptions__select";
            button.disabled = actionDisabled;
            button.title = actionDisabled
              ? "Only active subscriptions with an endpoint can be used for a browser push test."
              : "Use this subscription as the browser notification test target.";
            button.textContent = selected ? "Selected for test" : "Use for test";
            button.addEventListener("click", () => {
              selectPlatformNotificationBrowserSubscription(result);
            });
          }),
        );
      }),
    );
  });
}

function createPlatformNotificationSubscriptionTable(results: PlatformNotificationBrowserSubscriptionBrowseResult[]): HTMLElement {
  if (results.length === 0) {
    return createElement("p", (message) => {
      message.className = "section-muted platform-notifications-subscriptions__empty";
      message.textContent = platformNotificationSubscriptionBrowseStatus === "done"
        ? "No subscriptions matched the current filters."
        : "Load subscriptions to populate the results.";
    });
  }

  return createElement("div", (resultsWrap) => {
    resultsWrap.className = "platform-notifications-subscriptions__results";
    for (const result of results) {
      resultsWrap.append(createPlatformNotificationSubscriptionResultCard(result));
    }
  });
}

function setPlatformNotificationBrowseControlValue(form: HTMLFormElement, name: string, value: string | number): void {
  const control = form.elements.namedItem(name);
  if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
    control.value = String(value);
  }
}

function createPlatformNotificationSubscriptionBrowserPanel(): HTMLElement {
  const app = getPlatformNotificationTestTargetApp();
  const scope = getPlatformNotificationAppScope(app);
  const filters = platformNotificationSubscriptionBrowseFilters;
  const isLoading = platformNotificationSubscriptionBrowseStatus === "loading";
  const previousOffset = Math.max(0, platformNotificationSubscriptionBrowseOffset - filters.limit);
  const matchingLabel = platformNotificationSubscriptionBrowseStatus === "done"
    ? `${formatPlatformNotificationMatchingCount(platformNotificationSubscriptionBrowseMatchingRecords, platformNotificationSubscriptionBrowseMatchingExact)} matching`
    : "not loaded";
  const advancedFilterActive = Boolean(
    filters.status ||
    filters.permission ||
    filters.persistent !== DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS.persistent ||
    filters.hasEndpoint !== DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS.hasEndpoint ||
    filters.dateField !== DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS.dateField ||
    filters.datePreset !== DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS.datePreset ||
    filters.dateStart ||
    filters.dateEnd ||
    filters.bucket !== DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS.bucket ||
    filters.limit !== DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS.limit ||
    filters.scanLimit !== DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS.scanLimit
  );

  return createElement("article", (panel) => {
    panel.className = "form-card platform-notifications-subscriptions";
    panel.dataset.mfeScrollAnchor = "notifications-subscriptions-panel";
    panel.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap section-title-wrap--inline";
        header.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h3", (h3) => {
                h3.textContent = "Browser subscriptions";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = "Browse subscription records and rollups for the selected notification app.";
              }),
            );
          }),
          createElement("div", (chips) => {
            chips.className = "inline-actions";
            chips.append(
              createPlatformChip(scope?.appId ? getPlatformNotificationTestTargetLabel(app) : "no app selected", scope?.appId ? "" : "pending"),
              createPlatformChip(matchingLabel, platformNotificationSubscriptionBrowseStatus === "error" ? "error" : ""),
              createPlatformChip(`${formatPlatformNotificationInteger(platformNotificationSubscriptionBrowseTotalRecords)} total`),
            );
            if (platformNotificationSubscriptionBrowseScanTruncated) {
              chips.append(createPlatformChip("scan capped", "warning"));
            }
          }),
        );
      }),
      createElement("form", (form) => {
        form.className = "platform-notifications-subscriptions__form";
        form.innerHTML = `
          <input name="notification_app_id" type="hidden" />
          <input name="notification_organization_id" type="hidden" />
          <div class="platform-notifications-subscriptions__filters">
            <fieldset class="platform-notifications-subscriptions__filter-group platform-notifications-subscriptions__filter-group--primary">
              <legend>Value</legend>
              <div class="platform-notifications-subscriptions__filter-grid">
                <label>
                  Search by
                  <select name="subscription_browse_field">
                    <option value="all">Any field</option>
                    <option value="id">Subscription ID</option>
                    <option value="browser_installation_id">Browser installation ID</option>
                    <option value="user_id">User ID</option>
                    <option value="email">Email</option>
                    <option value="display_name">Display name</option>
                    <option value="source">Source</option>
                  </select>
                </label>
                <label data-subscription-search-query>
                  Search
                  <input name="subscription_browse_query" type="search" autocomplete="off" placeholder="Type a value" />
                </label>
                <label data-subscription-name-prefix>
                  Name starts with
                  <input name="subscription_browse_name_prefix" type="text" maxlength="32" autocomplete="off" placeholder="A" />
                </label>
              </div>
            </fieldset>
            <details class="platform-notifications-subscriptions__advanced" data-platform-details-key="notifications-subscription-advanced"${advancedFilterActive ? " open" : ""}>
              <summary>Advanced filters</summary>
              <div class="platform-notifications-subscriptions__advanced-body">
            <fieldset class="platform-notifications-subscriptions__filter-group">
              <legend>State</legend>
              <div class="platform-notifications-subscriptions__filter-grid">
                <label>
                  Status
                  <select name="subscription_browse_status">
                    <option value="">All statuses</option>
                    <option value="active">Active</option>
                    <option value="disabled">Disabled</option>
                    <option value="missing_subscription">Missing subscription</option>
                    <option value="expired">Expired</option>
                    <option value="superseded">Superseded</option>
                    <option value="stale">Stale</option>
                    <option value="error">Error</option>
                  </select>
                </label>
                <label>
                  Permission
                  <select name="subscription_browse_permission">
                    <option value="">All permissions</option>
                    <option value="granted">Granted</option>
                    <option value="default">Ask/default</option>
                    <option value="denied">Denied</option>
                    <option value="unsupported">Unsupported</option>
                  </select>
                </label>
                <label>
                  Persistent link
                  <select name="subscription_browse_persistent">
                    <option value="any">Any</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </label>
                <label>
                  Endpoint
                  <select name="subscription_browse_has_endpoint">
                    <option value="any">Any</option>
                    <option value="yes">Has endpoint</option>
                    <option value="no">Missing endpoint</option>
                  </select>
                </label>
              </div>
            </fieldset>
            <fieldset class="platform-notifications-subscriptions__filter-group">
              <legend>Date</legend>
              <div class="platform-notifications-subscriptions__filter-grid">
                <label>
                  Date field
                  <select name="subscription_browse_date_field">
                    <option value="last_seen_at">Last seen</option>
                    <option value="date_created">Created</option>
                    <option value="date_updated">Updated</option>
                    <option value="expiration_time">Expiration</option>
                  </select>
                </label>
                <label>
                  Range
                  <select name="subscription_browse_date_preset">
                    <option value="all">All time</option>
                    <option value="last_hour">Last hour</option>
                    <option value="last_24_hours">Last 24 hours</option>
                    <option value="today">Today</option>
                    <option value="this_week">This week</option>
                    <option value="last_7_days">Last 7 days</option>
                    <option value="custom">Custom</option>
                  </select>
                </label>
                <label data-subscription-custom-date>
                  From
                  <input name="subscription_browse_date_start" type="datetime-local" />
                </label>
                <label data-subscription-custom-date>
                  To
                  <input name="subscription_browse_date_end" type="datetime-local" />
                </label>
                <label>
                  Bucket
                  <select name="subscription_browse_bucket">
                    <option value="hour">Hour</option>
                    <option value="day">Day</option>
                    <option value="week">Week</option>
                  </select>
                </label>
              </div>
            </fieldset>
            <fieldset class="platform-notifications-subscriptions__filter-group">
              <legend>Results</legend>
              <div class="platform-notifications-subscriptions__filter-grid platform-notifications-subscriptions__filter-grid--compact">
                <label>
                  Page size
                  <select name="subscription_browse_limit">
                    <option value="25">25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                    <option value="250">250</option>
                  </select>
                </label>
                <label>
                  Stats sample
                  <select name="subscription_browse_scan_limit">
                    <option value="250">250</option>
                    <option value="500">500</option>
                    <option value="1000">1,000</option>
                    <option value="2500">2,500</option>
                    <option value="5000">5,000</option>
                  </select>
                </label>
              </div>
            </fieldset>
              </div>
            </details>
          </div>
          <div class="inline-actions form-actions platform-notifications-subscriptions__actions">
            <button type="submit" data-subscription-browse-load>Load</button>
            <button type="button" class="secondary" data-subscription-browse-prev>Previous</button>
            <button type="button" class="secondary" data-subscription-browse-next>Next</button>
            <button type="button" class="secondary" data-subscription-browse-reset>Reset filters</button>
          </div>
        `;
        setPlatformNotificationBrowseControlValue(form, "notification_app_id", scope?.appId || app?.id || platformNotificationTargetAppId || "");
        setPlatformNotificationBrowseControlValue(form, "notification_organization_id", scope?.organizationId || getPlatformNotificationSelectedOrganizationId() || "");
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_field", filters.field);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_query", filters.query);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_name_prefix", filters.namePrefix);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_status", filters.status);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_permission", filters.permission);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_persistent", filters.persistent);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_has_endpoint", filters.hasEndpoint);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_date_field", filters.dateField);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_date_preset", filters.datePreset);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_date_start", filters.dateStart);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_date_end", filters.dateEnd);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_bucket", filters.bucket);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_limit", filters.limit);
        setPlatformNotificationBrowseControlValue(form, "subscription_browse_scan_limit", filters.scanLimit);

        const syncSubscriptionFilterVisibility = () => {
          const nextFilters = readPlatformNotificationSubscriptionBrowseFilters(form);
          const isCustom = nextFilters.datePreset === "custom";
          form.querySelectorAll<HTMLElement>("[data-subscription-custom-date]").forEach((field) => {
            field.hidden = !isCustom;
            field.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
              input.disabled = !isCustom;
            });
          });
          const namePrefixField = form.querySelector<HTMLElement>("[data-subscription-name-prefix]");
          const namePrefixInput = form.elements.namedItem("subscription_browse_name_prefix");
          const showNamePrefix = nextFilters.field === "display_name" && !nextFilters.query;
          if (namePrefixField) {
            namePrefixField.hidden = !showNamePrefix;
          }
          if (namePrefixInput instanceof HTMLInputElement) {
            namePrefixInput.disabled = !showNamePrefix;
          }
          const queryField = form.querySelector<HTMLElement>("[data-subscription-search-query]");
          const queryInput = form.elements.namedItem("subscription_browse_query");
          if (queryField) {
            queryField.hidden = false;
          }
          if (queryInput instanceof HTMLInputElement) {
            queryInput.placeholder = nextFilters.field === "all"
              ? "ID, browser, email, name, source"
              : `Search ${nextFilters.field.replace(/_/g, " ")}`;
          }
        };
        syncSubscriptionFilterVisibility();

        form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input[name^='subscription_browse_'], select[name^='subscription_browse_']").forEach((control) => {
          const eventName = control instanceof HTMLInputElement && control.type !== "checkbox" ? "input" : "change";
          control.addEventListener(eventName, () => {
            platformNotificationSubscriptionBrowseFilters = readPlatformNotificationSubscriptionBrowseFilters(form);
            if (
              control.name === "subscription_browse_date_preset" ||
              control.name === "subscription_browse_field" ||
              control.name === "subscription_browse_query"
            ) {
              syncSubscriptionFilterVisibility();
            }
          });
        });

        const loadButton = form.querySelector<HTMLButtonElement>("[data-subscription-browse-load]");
        if (loadButton) {
          loadButton.disabled = !scope?.organizationId || isLoading;
          loadButton.textContent = isLoading ? "Loading..." : "Load";
        }
        const previousButton = form.querySelector<HTMLButtonElement>("[data-subscription-browse-prev]");
        if (previousButton) {
          previousButton.disabled = !scope?.organizationId || isLoading || platformNotificationSubscriptionBrowseOffset <= 0;
          previousButton.addEventListener("click", () => {
            void loadPlatformNotificationSubscriptionBrowser(form, previousOffset);
          });
        }
        const nextButton = form.querySelector<HTMLButtonElement>("[data-subscription-browse-next]");
        if (nextButton) {
          nextButton.disabled = !scope?.organizationId || isLoading || platformNotificationSubscriptionBrowseNextOffset === null;
          nextButton.addEventListener("click", () => {
            if (platformNotificationSubscriptionBrowseNextOffset !== null) {
              void loadPlatformNotificationSubscriptionBrowser(form, platformNotificationSubscriptionBrowseNextOffset);
            }
          });
        }
        const resetButton = form.querySelector<HTMLButtonElement>("[data-subscription-browse-reset]");
        if (resetButton) {
          resetButton.addEventListener("click", () => {
            platformNotificationSubscriptionBrowseFilters = {
              ...DEFAULT_PLATFORM_NOTIFICATION_SUBSCRIPTION_BROWSE_FILTERS,
            };
            clearPlatformNotificationSubscriptionBrowserState();
            render();
          });
        }
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          void loadPlatformNotificationSubscriptionBrowser(form, 0);
        });
      }),
      createElement("p", (message) => {
        message.className = platformNotificationSubscriptionBrowseStatus === "error"
          ? "section-muted organization-error platform-notifications-subscriptions__message"
          : "section-muted platform-notifications-subscriptions__message";
        message.textContent = platformNotificationSubscriptionBrowseMessage;
      }),
    );

    if (isLoading) {
      panel.append(createLoadingIndicator("Loading browser subscriptions..."));
    }
    if (platformNotificationSubscriptionBrowseStats) {
      panel.append(createPlatformNotificationSubscriptionStatsView(platformNotificationSubscriptionBrowseStats));
    }
    panel.append(createPlatformNotificationSubscriptionTable(platformNotificationSubscriptionBrowseResults));
  });
}

function getPlatformNotificationTemplateStatusTone(status: PlatformNotificationTemplateStatus): string {
  if (status === "published" || status === "active") {
    return "success";
  }
  if (status === "archived") {
    return "error";
  }
  return "pending";
}

function platformNotificationTemplateParameterLabels(value: unknown[] | Record<string, unknown>): string[] {
  return platformNotificationTemplateRequiredParameterKeys(value);
}

function createPlatformNotificationTemplateList(): HTMLElement {
  return createElement("div", (list) => {
    list.className = "platform-notification-templates__list";
    if (!platformNotificationTemplates.length) {
      list.append(
        createElement("p", (p) => {
          p.className = "section-muted platform-notification-templates__empty";
          p.textContent = platformNotificationTemplatesLoaded
            ? "No notification templates are stored in Directus yet."
            : "Load templates to populate this list.";
        }),
      );
      return;
    }
    for (const template of platformNotificationTemplates) {
      list.append(
        createElement("button", (button) => {
          button.type = "button";
          button.className = template.id === selectedPlatformNotificationTemplateId && platformNotificationTemplateFormMode === "existing"
            ? "platform-notification-templates__item platform-notification-templates__item--selected"
            : "platform-notification-templates__item";
          button.addEventListener("click", () => {
            selectedPlatformNotificationTemplateId = template.id;
            platformNotificationTemplateFormMode = "existing";
            platformNotificationTemplatesPanel = "editor";
            render();
          });
          button.append(
            createElement("span", (name) => {
              name.className = "platform-notification-templates__item-name";
              name.textContent = template.name || template.notification_key;
            }),
            createElement("span", (key) => {
              key.className = "platform-notification-templates__mono section-muted";
              key.textContent = template.notification_key;
            }),
            createElement("span", (meta) => {
              meta.className = "inline-actions";
              meta.append(
                createPlatformChip(template.status, getPlatformNotificationTemplateStatusTone(template.status)),
                createPlatformChip(template.locale || "default"),
                createPlatformChip(`${platformNotificationTemplateParameterLabels(template.required_parameters_json).length} params`),
              );
            }),
          );
        }),
      );
    }
  });
}

function setPlatformNotificationTemplateFormValues(form: HTMLFormElement, template: PlatformNotificationTemplateRecord): void {
  setValue(form, "notification_key", template.notification_key);
  setValue(form, "name", template.name);
  setValue(form, "status", template.status);
  setValue(form, "locale", template.locale);
  setValue(form, "description", template.description);
  setValue(form, "channels_json", stringifyTemplateJson(template.channels_json));
  setValue(form, "required_parameters_json", stringifyTemplateJson(template.required_parameters_json));
  setValue(form, "sample_parameters_json", stringifyTemplateJson(template.sample_parameters_json));
  setValue(form, "subject_template", template.subject_template);
  setValue(form, "title_template", template.title_template);
  setValue(form, "body_template", template.body_template);
  setValue(form, "text_template", template.text_template);
  setValue(form, "html_template", template.html_template);
  setValue(form, "data_template_json", stringifyTemplateJson(template.data_template_json));
  setValue(form, "options_template_json", stringifyTemplateJson(template.options_template_json));
  setValue(form, "assets_json", stringifyTemplateJson(template.assets_json));
  setValue(form, "stylesheets_json", stringifyTemplateJson(template.stylesheets_json));
  setValue(form, "metadata_json", stringifyTemplateJson(template.metadata_json));
}

function createPlatformNotificationTemplateEditorForm(
  selected: PlatformNotificationTemplateRecord | null,
  template: PlatformNotificationTemplateRecord,
  isBusy: boolean,
  modeLabel: string,
): HTMLElement {
  return createElement("form", (form) => {
    form.className = "platform-notification-templates__form";
    form.innerHTML = `
      <div class="platform-notification-templates__form-header">
        <strong data-template-mode-label></strong>
        <button type="button" class="secondary" data-template-list>List</button>
      </div>
      <div class="grid-two">
        <label>
          Notification key
          <input name="notification_key" type="text" autocomplete="off" required />
        </label>
        <label>
          Name
          <input name="name" type="text" autocomplete="off" required />
        </label>
        <label>
          Status
          <select name="status">
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <label>
          Locale
          <input name="locale" type="text" autocomplete="off" />
        </label>
      </div>
      <label>
        Description
        <textarea name="description" rows="2"></textarea>
      </label>
      <div class="grid-two">
        <label>
          Channels JSON
          <textarea name="channels_json" rows="4" spellcheck="false"></textarea>
        </label>
        <label>
          Required parameters JSON
          <textarea name="required_parameters_json" rows="4" spellcheck="false"></textarea>
        </label>
      </div>
      <label>
        Sample parameters JSON
        <textarea name="sample_parameters_json" rows="5" spellcheck="false"></textarea>
      </label>
      <div class="grid-two">
        <label>
          Subject template
          <input name="subject_template" type="text" autocomplete="off" />
        </label>
        <label>
          Title template
          <input name="title_template" type="text" autocomplete="off" />
        </label>
      </div>
      <div class="grid-two">
        <label>
          Body template
          <textarea name="body_template" rows="4"></textarea>
        </label>
        <label>
          Text template
          <textarea name="text_template" rows="4"></textarea>
        </label>
      </div>
      <label>
        HTML template
        <textarea name="html_template" rows="6" spellcheck="false"></textarea>
      </label>
      <div class="grid-two">
        <label>
          Data template JSON
          <textarea name="data_template_json" rows="6" spellcheck="false"></textarea>
        </label>
        <label>
          Options template JSON
          <textarea name="options_template_json" rows="6" spellcheck="false"></textarea>
        </label>
      </div>
      <div class="grid-two">
        <label>
          Assets JSON
          <textarea name="assets_json" rows="5" spellcheck="false"></textarea>
        </label>
        <label>
          Stylesheets JSON
          <textarea name="stylesheets_json" rows="5" spellcheck="false"></textarea>
        </label>
      </div>
      <label>
        Metadata JSON
        <textarea name="metadata_json" rows="4" spellcheck="false"></textarea>
      </label>
      <div class="inline-actions form-actions">
        <button type="submit">${platformNotificationTemplateFormMode === "new" ? "Create template" : "Save template"}</button>
        <button type="button" class="secondary" data-template-archive>Archive</button>
      </div>
    `;
    const modeLabelElement = form.querySelector<HTMLElement>("[data-template-mode-label]");
    if (modeLabelElement) {
      modeLabelElement.textContent = modeLabel;
    }
    const listButton = form.querySelector<HTMLButtonElement>("[data-template-list]");
    if (listButton) {
      listButton.addEventListener("click", () => {
        platformNotificationTemplatesPanel = "list";
        render();
      });
    }
    setPlatformNotificationTemplateFormValues(form, template);
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select").forEach((control) => {
      control.disabled = isBusy;
    });
    const submitButton = form.querySelector<HTMLButtonElement>("button[type='submit']");
    if (submitButton) {
      submitButton.disabled = isBusy;
      submitButton.textContent = platformNotificationTemplatesStatus === "saving"
        ? "Saving..."
        : platformNotificationTemplateFormMode === "new" ? "Create template" : "Save template";
    }
    const archiveButton = form.querySelector<HTMLButtonElement>("[data-template-archive]");
    if (archiveButton) {
      archiveButton.disabled = isBusy || !selected?.id || platformNotificationTemplateFormMode === "new" || selected.status === "archived";
      archiveButton.addEventListener("click", () => {
        void archiveSelectedPlatformNotificationTemplate();
      });
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void savePlatformNotificationTemplateFromForm(form);
    });
  });
}

function createPlatformNotificationTemplatesPanel(): HTMLElement {
  ensurePlatformNotificationTemplateSelection();
  const selected = getSelectedPlatformNotificationTemplate();
  const template = getEditingPlatformNotificationTemplate();
  const isBusy = platformNotificationTemplatesStatus === "loading" || platformNotificationTemplatesStatus === "saving";
  const activeCount = platformNotificationTemplates.filter((entry) => entry.status === "active" || entry.status === "published").length;
  const uniqueKeyCount = new Set(platformNotificationTemplates.map((entry) => entry.notification_key).filter(Boolean)).size;
  const modeLabel = platformNotificationTemplateFormMode === "new" ? "new template" : selected?.notification_key || "no template selected";

  return createElement("article", (panel) => {
    panel.className = "form-card platform-notification-templates";
    panel.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap section-title-wrap--inline";
        header.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h3", (h3) => {
                h3.textContent = "Notification templates";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = "Manage Directus-backed notification content, render parameters, and template assets.";
              }),
            );
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions";
            actions.append(
              createPlatformChip(`${platformNotificationTemplates.length} templates`),
              createPlatformChip(`${uniqueKeyCount} keys`),
              createPlatformChip(`${activeCount} active`, activeCount ? "success" : "pending"),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = isBusy;
                button.textContent = platformNotificationTemplatesStatus === "loading" ? "Loading..." : "Reload";
                button.addEventListener("click", () => {
                  void loadPlatformNotificationTemplates(true);
                });
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = isBusy;
                button.textContent = "New";
                button.addEventListener("click", () => {
                  platformNotificationTemplateFormMode = "new";
                  selectedPlatformNotificationTemplateId = null;
                  platformNotificationTemplatesPanel = "editor";
                  render();
                });
              }),
            );
          }),
        );
      }),
      createElement("p", (message) => {
        message.className = platformNotificationTemplatesStatus === "error"
          ? "section-muted organization-error platform-notification-templates__message"
          : "section-muted platform-notification-templates__message";
        message.textContent = platformNotificationTemplatesMessage;
      }),
      createPlatformSectionTabs<PlatformNotificationTemplatesPanel>(
        [
          { id: "list", label: "Templates", detail: `${platformNotificationTemplates.length}` },
          { id: "editor", label: platformNotificationTemplateFormMode === "new" ? "Create" : "Editor", detail: selected?.notification_key || "draft" },
        ],
        platformNotificationTemplatesPanel,
        (nextPanel) => {
          platformNotificationTemplatesPanel = nextPanel;
          render();
        },
      ),
      createElement("div", (layout) => {
        layout.className = "platform-notification-templates__layout";
        if (platformNotificationTemplatesPanel === "list") {
          layout.append(createPlatformNotificationTemplateList());
        } else {
          layout.append(createPlatformNotificationTemplateEditorForm(selected, template, isBusy, modeLabel));
        }
      }),
    );

    if (isBusy) {
      panel.append(createLoadingIndicator(platformNotificationTemplatesStatus === "saving" ? "Saving template..." : "Loading templates..."));
    }
  });
}

function createPlatformNotificationTemplatesPage(): HTMLElement {
  const activeCount = platformNotificationTemplates.filter((entry) => entry.status === "active" || entry.status === "published").length;
  const statusDescription = platformNotificationTemplatesStatus === "loading"
    ? "Loading Directus notification templates..."
    : "View and edit Directus-backed notification templates.";

  return createElement("section", (section) => {
    section.className = "section-card platform-notification-templates-page";
    section.append(
      createElement("div", (titleBar) => {
        titleBar.className = "section-title-wrap section-title-wrap--inline";
        titleBar.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h2", (h2) => {
                h2.textContent = "Notification Templates";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = statusDescription;
              }),
              createElement("div", (chips) => {
                chips.className = "inline-actions notification-status-strip";
                chips.append(
                  createPlatformChip(`${platformNotificationTemplates.length} templates`),
                  createPlatformChip(`${activeCount} active`, activeCount ? "success" : "pending"),
                  createPlatformChip(platformNotificationTemplatesStatus),
                );
              }),
            );
          }),
        );
      }),
      createPlatformNotificationTemplatesPanel(),
    );
  });
}

function createPlatformNotificationsPage(): HTMLElement {
  ensurePlatformNotificationTargetAppFallback();
  const sortedApps = [...platformApps].sort((left, right) => {
    const realmCompare = left.keycloak_realm.localeCompare(right.keycloak_realm);
    return realmCompare !== 0 ? realmCompare : left.app_key.localeCompare(right.app_key);
  });
  const targetApp = getPlatformNotificationTestTargetApp();
  const statusDescription = platformManagementLoading
    ? "Loading platform app records..."
    : platformManagementRefreshing
      ? "Refreshing platform app records..."
      : "Send test notifications or browse browser subscription records.";

  return createElement("section", (section) => {
    section.className = "section-card platform-notifications-page";
    section.dataset.mfeScrollAnchor = "notifications-page";
    section.append(
      createElement("div", (titleBar) => {
        titleBar.className = "section-title-wrap section-title-wrap--inline";
        titleBar.dataset.mfeScrollAnchor = "notifications-header";
        titleBar.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h2", (h2) => {
                h2.textContent = "Notifications";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = statusDescription;
              }),
              createElement("div", (chips) => {
                chips.className = "inline-actions notification-status-strip";
                chips.append(
                  createPlatformChip(`${platformApps.length} apps`),
                  createPlatformChip(targetApp ? getPlatformNotificationTestTargetLabel(targetApp) : "no app selected"),
                  createPlatformChip(platformNotificationsPanel === "test" ? "test" : "subscriptions"),
                  createPlatformChip(getPlatformNotificationTestStatusLabel(), getPlatformNotificationTestStatusTone()),
                );
              }),
            );
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = platformManagementLoading;
                button.textContent = platformManagementLoading ? "Loading..." : "Reload";
                button.addEventListener("click", () => {
                  void loadPlatformManagement(true);
                });
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = !targetApp;
                button.textContent = "Open app";
                button.addEventListener("click", () => {
                  if (!targetApp) {
                    return;
                  }
                  selectedPlatformAppDetailId = targetApp.id;
                  platformDeploymentsPanel = "workspace";
                  setView("deployments");
                });
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Templates";
                button.addEventListener("click", () => {
                  setView("templates");
                });
              }),
            );
          }),
        );
      }),
    );

    if (platformManagementError) {
      section.append(
        createElement("p", (notice) => {
          notice.className = "section-muted organization-error";
          notice.textContent = platformManagementError;
        }),
      );
    }

    if (platformManagementLoading && !platformManagementLoaded) {
      section.append(createLoadingIndicator("Loading platform app records..."));
    }

    section.append(
      createPlatformNotificationTargetPanel(sortedApps, targetApp),
      createPlatformSectionTabs<PlatformNotificationsPanel>(
        [
          { id: "test", label: "Delivery test", detail: getPlatformNotificationTestStatusLabel() },
          { id: "subscriptions", label: "Subscriptions", detail: `${formatPlatformNotificationInteger(platformNotificationSubscriptionBrowseMatchingRecords)} matching` },
        ],
        platformNotificationsPanel,
        (nextPanel) => {
          platformNotificationsPanel = nextPanel;
          render();
        },
      ),
    );

    section.append(
      platformNotificationsPanel === "subscriptions"
        ? createPlatformNotificationSubscriptionBrowserPanel()
        : createPlatformNotificationTestPanel(),
    );
  });
}

function createPlatformNotificationTargetPanel(apps: PlatformApp[], targetApp: PlatformApp | null): HTMLElement {
  const organizationOptions = getPlatformOrganizationOptions();
  const scope = getPlatformNotificationAppScope(targetApp);
  const selectedOrganizationId = getPlatformNotificationSelectedOrganizationId();
  return createElement("article", (panel) => {
    panel.className = "form-card platform-notifications-target";
    panel.dataset.mfeScrollAnchor = "notifications-target";
    panel.append(
      createElement("div", (header) => {
        header.dataset.notificationTargetHeader = "true";
        header.className = "section-title-wrap section-title-wrap--inline";
        header.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h3", (h3) => {
                h3.textContent = "Notification app";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = targetApp
                  ? `${targetApp.display_name || targetApp.app_key} uses ${targetApp.production_hostname || targetApp.preview_hostname || targetApp.domain || "the selected domain"}.`
                  : "Select a platform app before searching browser subscriptions.";
              }),
            );
          }),
          createElement("div", (chips) => {
            chips.className = "inline-actions";
            if (targetApp) {
              chips.append(
                createPlatformChip(targetApp.keycloak_realm),
                createPlatformChip(targetApp.deployment_status.replace(/_/g, " "), getPlatformDeploymentTone(targetApp.deployment_status)),
              );
            } else {
              chips.append(createPlatformChip("no app selected", "pending"));
            }
          }),
        );
      }),
    );

    panel.append(
      createElement("p", (status) => {
        status.dataset.notificationTargetStatus = "true";
        status.className = "section-muted organization-notification-test__lookup-message";
        status.hidden = apps.length > 0 && organizationOptions.length > 0;
        status.textContent = apps.length === 0
          ? platformManagementLoading
            ? "Loading apps..."
            : "No platform apps are available for notification testing."
          : platformManagementLoading
            ? "Loading organizations..."
            : "No organizations were returned by the platform registry. Reload this view before searching subscriptions.";
      }),
    );

    panel.append(
      createElement("div", (controls) => {
        controls.className = "platform-notifications-target__controls";
        controls.append(
          createElement("label", (label) => {
            label.textContent = "Organization";
            label.append(
              createElement("select", (select) => {
                select.name = "notification_organization_id";
                select.disabled = organizationOptions.length === 0;
                if (organizationOptions.length === 0) {
                  select.append(
                    createElement("option", (option) => {
                      option.value = "";
                      option.textContent = "No organizations loaded";
                    }),
                  );
                }
                for (const organization of organizationOptions) {
                  select.append(
                    createElement("option", (option) => {
                      option.value = organization.id;
                      option.selected = organization.id === selectedOrganizationId;
                      option.textContent = organization.name || organization.organization_key || organization.id;
                    }),
                  );
                }
                select.addEventListener("change", () => {
                  setPlatformNotificationTargetOrganization(select.value);
                  render();
                });
              }),
            );
          }),
          createElement("label", (label) => {
            label.textContent = "App";
            label.append(
              createElement("select", (select) => {
                select.name = "notification_app_id";
                select.disabled = apps.length === 0;
                select.value = targetApp?.id || "";
                if (apps.length === 0) {
                  select.append(
                    createElement("option", (option) => {
                      option.value = "";
                      option.textContent = "No apps loaded";
                    }),
                  );
                }
                for (const app of apps) {
                  select.append(
                    createElement("option", (option) => {
                      option.value = app.id;
                      option.dataset.organizationId = app.organization_id || "";
                      option.selected = app.id === targetApp?.id;
                      option.textContent = `${app.keycloak_realm}/${app.app_key} - ${app.display_name || app.app_key}`;
                    }),
                  );
                }
                select.addEventListener("change", () => {
                  const selectedOption = select.selectedOptions.item(0);
                  setPlatformNotificationTargetApp(
                    select.value,
                    selectedOption?.dataset.organizationId || getPlatformNotificationSelectedOrganizationId(),
                  );
                  render();
                });
              }),
            );
          }),
        );
      }),
    );

    panel.append(
      createElement("div", (meta) => {
        meta.dataset.notificationTargetMeta = "true";
        meta.className = "platform-notifications-target__meta";
        meta.hidden = !scope;
        if (scope) {
          meta.append(
            createElement("span", (item) => {
              item.textContent = scope.organizationId
                ? `Organization ${scope.organizationId}`
                : "Organization context missing";
            }),
            createElement("span", (item) => {
              item.textContent = `App ${scope.appId}`;
            }),
          );
        }
      }),
    );
  });
}

function createPlatformNotificationTestPanel(): HTMLElement {
  const app = getPlatformNotificationTestTargetApp();
  const scope = getPlatformNotificationAppScope(app);
  const testProvider = getPlatformNotificationTestProvider(platformNotificationTestProviderKey);
  platformNotificationTestTargetType = normalizePlatformNotificationTargetTypeForProvider(
    platformNotificationTestTargetType,
    testProvider,
  );
  const isEmailProvider = isPlatformNotificationEmailProvider(testProvider);
  const usesTemplateSelector = isPlatformNotificationTemplateProvider(testProvider);
  const selectedTestTemplate = usesTemplateSelector
    ? ensurePlatformNotificationTestTemplateSelection(testProvider)
    : null;
  if (usesTemplateSelector && selectedTestTemplate && !platformNotificationTestParametersJson.trim()) {
    seedPlatformNotificationTestParametersForTemplate(
      selectedTestTemplate,
      app,
      testProvider,
      platformNotificationTestTargetType,
      scope,
    );
  }
  const testTemplateOptions = usesTemplateSelector ? getPlatformNotificationTestTemplateOptions(testProvider) : [];
  const effectiveEmailTarget = platformNotificationTestEmailTarget;
  const isBusy = platformNotificationTestStatus === "checking" || platformNotificationTestStatus === "sending";
  const canSubmit = Boolean(app) && !isBusy &&
    (
      (testProvider.channel === "browser_push" && platformNotificationTestTargetType === "current_browser" && Boolean(selectedTestTemplate)) ||
      (testProvider.channel === "browser_push" && platformNotificationTestTargetType === "browser_subscription" && Boolean(platformNotificationTestBrowserSubscriptionId) && Boolean(selectedTestTemplate)) ||
      (testProvider.channel === "browser_push" && platformNotificationTestTargetType === "user" && Boolean(effectiveEmailTarget) && Boolean(selectedTestTemplate)) ||
      (testProvider.channel === "email" && Boolean(effectiveEmailTarget) && Boolean(selectedTestTemplate))
    );
  const targetLabel = getPlatformNotificationTestTargetLabel(app);

  return createElement("article", (panel) => {
    panel.className = "form-card organization-notification-test";
    panel.dataset.mfeScrollAnchor = "notifications-test-panel";
    panel.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap section-title-wrap--inline";
        header.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h3", (h3) => {
                h3.textContent = "Notification delivery test";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = "Queue a test notification through a supported delivery provider.";
              }),
            );
          }),
          createElement("div", (chips) => {
            chips.className = "inline-actions";
            chips.append(
              createPlatformChip(testProvider.label),
              createPlatformChip(targetLabel),
              createPlatformChip(getPlatformNotificationTestStatusLabel(), getPlatformNotificationTestStatusTone()),
            );
          }),
        );
      }),
      createElement("form", (form) => {
        form.className = "organization-notification-test__form";
        form.innerHTML = `
          <input name="notification_app_id" type="hidden" />
          <input name="notification_organization_id" type="hidden" />
          <div class="grid-two organization-notification-test__target-grid">
            <label>
              Provider
              <select name="provider_key"></select>
            </label>
            <label data-notification-target-type-control>
              Target
              <select name="target_type"></select>
            </label>
            <label data-notification-target-current>
              Current browser subscription
              <input name="current_subscription_id" type="text" readonly />
            </label>
            <label data-notification-target-email hidden>
              <span data-notification-target-email-label>Recipient email address</span>
              <input name="email_target" type="email" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="person@example.com" />
            </label>
          </div>
          <div class="organization-notification-test__template" data-notification-template-panel hidden>
            <div class="grid-two organization-notification-test__template-grid">
              <label>
                <span data-notification-template-label>Notification template</span>
                <select name="template_id"></select>
              </label>
              <div class="organization-notification-test__template-actions">
                <span class="section-muted" data-notification-template-status></span>
                <button type="button" class="secondary" data-notification-template-reload>Reload templates</button>
              </div>
            </div>
            <label>
              Parameters JSON
              <textarea name="parameters_json" rows="8" spellcheck="false"></textarea>
            </label>
          </div>
          <div class="organization-notification-test__lookup" data-notification-target-lookup hidden>
            <div class="grid-two">
              <label>
                Search by
                <select name="subscription_search_field">
                  <option value="all">Any field</option>
                  <option value="id">Subscription ID</option>
                  <option value="user_id">User ID</option>
                  <option value="email">Email</option>
                  <option value="display_name">Display name</option>
                </select>
              </label>
              <label>
                Lookup
                <input name="subscription_search_query" type="search" autocomplete="off" placeholder="Type part of an id, name, or email" />
              </label>
            </div>
            <div class="inline-actions">
              <button type="button" class="secondary" data-notification-subscription-search>Search subscriptions</button>
            </div>
            <p class="section-muted">Searches all active browser subscriptions in the selected organization. Each result identifies its originating app.</p>
            <label>
              Selected browser subscription
              <input name="browser_subscription_id" type="text" readonly />
            </label>
            <div class="organization-notification-test__results" data-notification-subscription-results></div>
          </div>
          <fieldset class="organization-notification-test__presentation" data-notification-presentation>
            <legend>Browser presentation tests</legend>
            <p class="section-muted">Choose a repeatable coverage case, then customize its tone, icon, image, click target, or action buttons before sending.</p>
            <div class="inline-actions organization-notification-test__presentation-presets" aria-label="Presentation test cases">
              <button type="button" class="secondary" data-notification-presentation-preset="basic">Basic</button>
              <button type="button" class="secondary" data-notification-presentation-preset="click_url">Click URL</button>
              <button type="button" class="secondary" data-notification-presentation-preset="multiple_actions">Multiple actions</button>
              <button type="button" class="secondary" data-notification-presentation-preset="image">Image</button>
              <button type="button" class="secondary" data-notification-presentation-preset="success">Success</button>
              <button type="button" class="secondary" data-notification-presentation-preset="warning">Warning</button>
              <button type="button" class="secondary" data-notification-presentation-preset="error">Error</button>
              <button type="button" class="secondary" data-notification-presentation-preset="full">Image + actions</button>
            </div>
            <div class="grid-two organization-notification-test__presentation-grid">
              <label>
                Notification click URL
                <input name="presentation_url" type="text" inputmode="url" maxlength="2048" autocomplete="off" placeholder="/?view=notifications" data-notification-presentation-control />
              </label>
              <label>
                Notification image URL
                <input name="presentation_image_url" type="text" inputmode="url" maxlength="2048" autocomplete="off" placeholder="/path/to/image.png" data-notification-presentation-control />
              </label>
              <label>
                Notification icon URL
                <input name="presentation_icon_url" type="text" inputmode="url" maxlength="2048" autocomplete="off" placeholder="/api/cms/icon?kind=icon-192" data-notification-presentation-control />
              </label>
              <label>
                In-app tone
                <select name="presentation_tone" data-notification-presentation-control>
                  <option value="">Automatic from severity</option>
                  <option value="neutral">Neutral</option>
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                  <option value="error">Error</option>
                </select>
              </label>
              <label class="organization-notification-test__presentation-wide">
                Image alt text
                <input name="presentation_image_alt" type="text" maxlength="200" autocomplete="off" placeholder="Describe the notification image" data-notification-presentation-control />
              </label>
            </div>
            <div class="organization-notification-test__presentation-actions">
              <div class="organization-notification-test__presentation-heading">
                <strong>Action buttons</strong>
                <span class="section-muted">Up to three. IDs must be unique; navigation URLs stay on this app's origin.</span>
              </div>
              ${[1, 2, 3].map((number) => `
                <div class="organization-notification-test__presentation-action" data-notification-presentation-action="${number - 1}">
                  <strong>Action ${number}</strong>
                  <div class="grid-two organization-notification-test__presentation-action-grid">
                    <label>
                      ID
                      <input name="presentation_action_${number}_id" type="text" maxlength="64" autocomplete="off" placeholder="open" data-notification-presentation-control />
                    </label>
                    <label>
                      Label
                      <input name="presentation_action_${number}_label" type="text" maxlength="80" autocomplete="off" placeholder="Open" data-notification-presentation-control />
                    </label>
                    <label>
                      URL
                      <input name="presentation_action_${number}_url" type="text" inputmode="url" maxlength="2048" autocomplete="off" placeholder="/" data-notification-presentation-control />
                    </label>
                    <label>
                      Icon URL
                      <input name="presentation_action_${number}_icon_url" type="text" inputmode="url" maxlength="2048" autocomplete="off" placeholder="/path/to/action-icon.png" data-notification-presentation-control />
                    </label>
                  </div>
                </div>
              `).join("")}
            </div>
            <details class="organization-notification-test__presentation-json">
              <summary>Advanced presentation JSON</summary>
              <label>
                Presentation JSON
                <textarea name="presentation_json" rows="10" spellcheck="false"></textarea>
              </label>
              <div class="inline-actions">
                <button type="button" class="secondary" data-notification-presentation-apply-json>Apply JSON to fields</button>
                <button type="button" class="secondary" data-notification-presentation-clear>Clear presentation</button>
              </div>
              <span class="section-muted">The JSON editor uses the engine's exact presentation contract for advanced or negative tests.</span>
            </details>
          </fieldset>
          <div class="grid-two" data-notification-basic-content>
            <label>
              Subject
              <input name="subject" type="text" maxlength="140" autocomplete="off" />
            </label>
            <label>
              Message
              <textarea name="body" rows="2" maxlength="320"></textarea>
            </label>
          </div>
          <div class="inline-actions form-actions">
            <button type="button" class="secondary" data-notification-test-refresh>Refresh status</button>
            <button type="submit">Send test</button>
          </div>
        `;
        const subjectInput = form.elements.namedItem("subject");
        if (subjectInput instanceof HTMLInputElement) {
          subjectInput.value = platformNotificationTestSubject;
        }
        const bodyInput = form.elements.namedItem("body");
        if (bodyInput instanceof HTMLTextAreaElement) {
          bodyInput.value = platformNotificationTestBody;
        }
        const presentationInput = form.elements.namedItem("presentation_json");
        if (presentationInput instanceof HTMLTextAreaElement) {
          presentationInput.value = platformNotificationTestPresentationJson;
          presentationInput.addEventListener("input", () => {
            platformNotificationTestPresentationJson = presentationInput.value;
            presentationInput.setCustomValidity("");
          });
        }
        const getPresentationControl = (name: string): HTMLInputElement | HTMLSelectElement | null => {
          const control = form.elements.namedItem(name);
          return control instanceof HTMLInputElement || control instanceof HTMLSelectElement ? control : null;
        };
        const setPresentationControlValue = (name: string, value: unknown) => {
          const control = getPresentationControl(name);
          if (control) control.value = typeof value === "string" ? value : "";
        };
        const applyPresentationToControls = (presentation: Record<string, unknown>) => {
          setPresentationControlValue("presentation_url", presentation.url);
          setPresentationControlValue("presentation_icon_url", presentation.icon_url);
          setPresentationControlValue("presentation_image_url", presentation.image_url);
          setPresentationControlValue("presentation_image_alt", presentation.image_alt);
          setPresentationControlValue("presentation_tone", presentation.tone);
          const actions = Array.isArray(presentation.actions) ? presentation.actions : [];
          for (let index = 0; index < 3; index += 1) {
            const action = asRecord(actions[index]) ?? {};
            const number = index + 1;
            setPresentationControlValue(`presentation_action_${number}_id`, action.id);
            setPresentationControlValue(`presentation_action_${number}_label`, action.label);
            setPresentationControlValue(`presentation_action_${number}_url`, action.url);
            setPresentationControlValue(`presentation_action_${number}_icon_url`, action.icon_url);
          }
        };
        const presentationFromControls = (): Record<string, unknown> => {
          const actions: Record<string, unknown>[] = [];
          for (let index = 0; index < 3; index += 1) {
            const number = index + 1;
            const id = getPresentationControl(`presentation_action_${number}_id`)?.value.trim() || "";
            const label = getPresentationControl(`presentation_action_${number}_label`)?.value.trim() || "";
            const url = getPresentationControl(`presentation_action_${number}_url`)?.value.trim() || "";
            const iconUrl = getPresentationControl(`presentation_action_${number}_icon_url`)?.value.trim() || "";
            if (id || label || url || iconUrl) {
              actions.push({
                ...(id ? { id } : {}),
                ...(label ? { label } : {}),
                ...(url ? { url } : {}),
                ...(iconUrl ? { icon_url: iconUrl } : {}),
              });
            }
          }
          const url = getPresentationControl("presentation_url")?.value.trim() || "";
          const iconUrl = getPresentationControl("presentation_icon_url")?.value.trim() || "";
          const imageUrl = getPresentationControl("presentation_image_url")?.value.trim() || "";
          const imageAlt = getPresentationControl("presentation_image_alt")?.value.trim() || "";
          const tone = getPresentationControl("presentation_tone")?.value.trim() || "";
          return {
            ...(url ? { url } : {}),
            ...(iconUrl ? { icon_url: iconUrl } : {}),
            ...(imageUrl ? { image_url: imageUrl } : {}),
            ...(imageAlt ? { image_alt: imageAlt } : {}),
            ...(tone ? { tone } : {}),
            ...(actions.length ? { actions } : {}),
          };
        };
        const syncPresentationJsonFromControls = () => {
          platformNotificationTestPresentationJson = formatJsonForForm(presentationFromControls());
          if (presentationInput instanceof HTMLTextAreaElement) {
            presentationInput.value = platformNotificationTestPresentationJson;
            presentationInput.setCustomValidity("");
          }
        };
        try {
          applyPresentationToControls(parsePlatformNotificationTestPresentationJson(platformNotificationTestPresentationJson));
        } catch {
          applyPresentationToControls({});
        }
        for (const control of form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-notification-presentation-control]")) {
          control.disabled = isBusy;
          control.addEventListener("input", syncPresentationJsonFromControls);
        }
        for (const presetButton of form.querySelectorAll<HTMLButtonElement>("[data-notification-presentation-preset]")) {
          presetButton.disabled = isBusy;
          presetButton.addEventListener("click", () => {
            const presetKey = presetButton.dataset.notificationPresentationPreset as PlatformNotificationPresentationPreset | undefined;
            if (!presetKey || !(presetKey in PLATFORM_NOTIFICATION_PRESENTATION_PRESETS)) return;
            const presentation = PLATFORM_NOTIFICATION_PRESENTATION_PRESETS[presetKey];
            platformNotificationTestPresentationJson = formatJsonForForm(presentation);
            applyPresentationToControls(presentation);
            if (presentationInput instanceof HTMLTextAreaElement) {
              presentationInput.value = platformNotificationTestPresentationJson;
              presentationInput.setCustomValidity("");
            }
          });
        }
        const applyPresentationJsonButton = form.querySelector<HTMLButtonElement>("[data-notification-presentation-apply-json]");
        if (applyPresentationJsonButton) {
          applyPresentationJsonButton.disabled = isBusy;
          applyPresentationJsonButton.addEventListener("click", () => {
            if (!(presentationInput instanceof HTMLTextAreaElement)) return;
            try {
              const presentation = parsePlatformNotificationTestPresentationJson(presentationInput.value);
              platformNotificationTestPresentationJson = formatJsonForForm(presentation);
              presentationInput.value = platformNotificationTestPresentationJson;
              presentationInput.setCustomValidity("");
              applyPresentationToControls(presentation);
            } catch (error) {
              presentationInput.setCustomValidity(error instanceof Error ? error.message : "Invalid notification presentation.");
              presentationInput.reportValidity();
            }
          });
        }
        const clearPresentationButton = form.querySelector<HTMLButtonElement>("[data-notification-presentation-clear]");
        if (clearPresentationButton) {
          clearPresentationButton.disabled = isBusy;
          clearPresentationButton.addEventListener("click", () => {
            platformNotificationTestPresentationJson = "{}";
            applyPresentationToControls({});
            if (presentationInput instanceof HTMLTextAreaElement) {
              presentationInput.value = platformNotificationTestPresentationJson;
              presentationInput.setCustomValidity("");
            }
          });
        }
        const appIdInput = form.elements.namedItem("notification_app_id");
        if (appIdInput instanceof HTMLInputElement) {
          appIdInput.value = scope?.appId || app?.id || platformNotificationTargetAppId || "";
        }
        const organizationIdInput = form.elements.namedItem("notification_organization_id");
        if (organizationIdInput instanceof HTMLInputElement) {
          organizationIdInput.value = scope?.organizationId ||
            getPlatformNotificationSelectedOrganizationId() ||
            app?.organization_id ||
            platformNotificationTargetOrganizationId ||
            getSelectedPlatformOrganization()?.id ||
            "";
        }
        const getCurrentNotificationTestProvider = () => getPlatformNotificationTestProvider(
          normalizePlatformNotificationTestProviderKey(
            form.elements.namedItem("provider_key") instanceof HTMLSelectElement
              ? (form.elements.namedItem("provider_key") as HTMLSelectElement).value
              : platformNotificationTestProviderKey,
          ),
        );
        const canSubmitCurrentNotificationTestForm = () => {
          if (
            !getPlatformNotificationTestTargetApp()
            || platformNotificationTestStatus === "checking"
            || platformNotificationTestStatus === "sending"
          ) {
            return false;
          }
          const currentProvider = getCurrentNotificationTestProvider();
          const currentTargetType = normalizePlatformNotificationTargetTypeForProvider(
            form.elements.namedItem("target_type") instanceof HTMLSelectElement
              ? (form.elements.namedItem("target_type") as HTMLSelectElement).value
              : platformNotificationTestTargetType,
            currentProvider,
          );
          const templateControl = form.elements.namedItem("template_id");
          if (
            isPlatformNotificationTemplateProvider(currentProvider) &&
            !(templateControl instanceof HTMLSelectElement && Boolean(templateControl.value.trim()))
          ) {
            return false;
          }
          if (currentProvider.channel === "email") {
            const emailControl = form.elements.namedItem("email_target");
            return emailControl instanceof HTMLInputElement && Boolean(emailControl.value.trim());
          }
          if (currentProvider.channel === "browser_push" && currentTargetType === "user") {
            const emailControl = form.elements.namedItem("email_target");
            return emailControl instanceof HTMLInputElement && Boolean(emailControl.value.trim());
          }
          if (currentProvider.channel === "browser_push" && currentTargetType === "current_browser") {
            return true;
          }
          const browserSubscriptionControl = form.elements.namedItem("browser_subscription_id");
          return browserSubscriptionControl instanceof HTMLInputElement && Boolean(browserSubscriptionControl.value.trim());
        };
        const updateNotificationTestSubmitButton = () => {
          const button = form.querySelector<HTMLButtonElement>("button[type=\"submit\"]");
          if (button) {
            button.disabled = !canSubmitCurrentNotificationTestForm();
          }
        };
        const providerSelect = form.elements.namedItem("provider_key");
        if (providerSelect instanceof HTMLSelectElement) {
          providerSelect.textContent = "";
          for (const provider of PLATFORM_NOTIFICATION_TEST_PROVIDERS) {
            providerSelect.append(
              createElement("option", (option) => {
                option.value = provider.key;
                option.selected = provider.key === testProvider.key;
                option.textContent = provider.label;
              }),
            );
          }
          providerSelect.value = testProvider.key;
          providerSelect.addEventListener("change", () => {
            const providerKey = normalizePlatformNotificationTestProviderKey(providerSelect.value);
            const provider = getPlatformNotificationTestProvider(providerKey);
            platformNotificationTestProviderKey = providerKey;
            platformNotificationTestTargetType = normalizePlatformNotificationTargetTypeForProvider(
              platformNotificationTestTargetType,
              provider,
            );
            platformNotificationTestBrowserSubscriptionId = "";
            platformNotificationTestTemplateId = "";
            platformNotificationTestParametersJson = "";
            render();
          });
        }
        const targetSelect = form.elements.namedItem("target_type");
        if (targetSelect instanceof HTMLSelectElement) {
          targetSelect.textContent = "";
          for (const targetType of testProvider.targetTypes) {
            targetSelect.append(
              createElement("option", (option) => {
                option.value = targetType;
                option.selected = targetType === platformNotificationTestTargetType;
                option.textContent = getPlatformNotificationTargetTypeLabel(targetType);
              }),
            );
          }
          targetSelect.value = platformNotificationTestTargetType;
          targetSelect.disabled = testProvider.targetTypes.length <= 1;
        }
        const targetTypeField = form.querySelector<HTMLElement>("[data-notification-target-type-control]");
        if (targetTypeField) {
          targetTypeField.hidden = testProvider.targetTypes.length <= 1;
        }
        const currentSubscriptionInput = form.elements.namedItem("current_subscription_id");
        if (currentSubscriptionInput instanceof HTMLInputElement) {
          currentSubscriptionInput.value = platformNotificationTestContext?.browser_push.subscription_id || "";
          currentSubscriptionInput.placeholder = "Refresh status to load this browser";
        }
        const emailTargetInput = form.elements.namedItem("email_target");
        if (emailTargetInput instanceof HTMLInputElement) {
          emailTargetInput.value = effectiveEmailTarget;
          platformNotificationTestEmailTarget = emailTargetInput.value.trim();
          emailTargetInput.addEventListener("input", () => {
            platformNotificationTestEmailTarget = emailTargetInput.value.trim();
            updateNotificationTestSubmitButton();
          });
        }
        const templatePanel = form.querySelector<HTMLElement>("[data-notification-template-panel]");
        if (templatePanel) {
          templatePanel.hidden = !usesTemplateSelector;
        }
        const templateLabel = form.querySelector<HTMLElement>("[data-notification-template-label]");
        if (templateLabel) {
          templateLabel.textContent = getPlatformNotificationProviderTemplateLabel(testProvider);
        }
        const templateSelect = form.elements.namedItem("template_id");
        if (templateSelect instanceof HTMLSelectElement) {
          templateSelect.textContent = "";
          if (platformNotificationTemplatesStatus === "loading") {
            templateSelect.append(
              createElement("option", (option) => {
                option.value = "";
                option.textContent = "Loading templates...";
              }),
            );
          } else if (!testTemplateOptions.length) {
            templateSelect.append(
              createElement("option", (option) => {
                option.value = "";
                option.textContent = platformNotificationTemplatesStatus === "error"
                  ? "Templates unavailable"
                  : getPlatformNotificationProviderTemplateEmptyLabel(testProvider);
              }),
            );
          } else {
            for (const template of testTemplateOptions) {
              const value = getPlatformNotificationTestTemplateSelectValue(template);
              templateSelect.append(
                createElement("option", (option) => {
                  option.value = value;
                  option.selected = selectedTestTemplate
                    ? value === getPlatformNotificationTestTemplateSelectValue(selectedTestTemplate)
                    : value === platformNotificationTestTemplateId;
                  option.textContent = getPlatformNotificationTestTemplateLabel(template);
                }),
              );
            }
          }
          templateSelect.value = selectedTestTemplate
            ? getPlatformNotificationTestTemplateSelectValue(selectedTestTemplate)
            : platformNotificationTestTemplateId;
          templateSelect.disabled = !usesTemplateSelector || isBusy || platformNotificationTemplatesStatus === "loading" || !testTemplateOptions.length;
          templateSelect.addEventListener("change", () => {
            const currentProvider = getCurrentNotificationTestProvider();
            const currentApp = getPlatformNotificationTestTargetApp();
            const currentScope = getPlatformNotificationAppScope(currentApp);
            const currentTargetType = normalizePlatformNotificationTargetTypeForProvider(
              targetSelect instanceof HTMLSelectElement ? targetSelect.value : platformNotificationTestTargetType,
              currentProvider,
            );
            platformNotificationTestTemplateId = templateSelect.value;
            seedPlatformNotificationTestParametersForTemplate(
              findPlatformNotificationTestTemplate(platformNotificationTestTemplateId, currentProvider),
              currentApp,
              currentProvider,
              currentTargetType,
              currentScope,
            );
            render();
          });
        }
        const templateStatus = form.querySelector<HTMLElement>("[data-notification-template-status]");
        if (templateStatus) {
          templateStatus.textContent = platformNotificationTemplatesStatus === "loading"
            ? "Loading templates..."
            : platformNotificationTemplatesStatus === "error"
              ? platformNotificationTemplatesMessage
              : `${testTemplateOptions.length} ${testProvider.channel.replace("_", " ")} template${testTemplateOptions.length === 1 ? "" : "s"}`;
        }
        const templateReloadButton = form.querySelector<HTMLButtonElement>("[data-notification-template-reload]");
        if (templateReloadButton) {
          templateReloadButton.disabled = platformNotificationTemplatesStatus === "loading" || platformNotificationTemplatesStatus === "saving";
          templateReloadButton.addEventListener("click", () => {
            void loadPlatformNotificationTemplates(true);
          });
        }
        const parametersInput = form.elements.namedItem("parameters_json");
        if (parametersInput instanceof HTMLTextAreaElement) {
          parametersInput.value = platformNotificationTestParametersJson;
          parametersInput.addEventListener("input", () => {
            platformNotificationTestParametersJson = parametersInput.value;
            updateNotificationTestSubmitButton();
          });
        }
        const currentTargetField = form.querySelector<HTMLElement>("[data-notification-target-current]");
        const lookupTargetField = form.querySelector<HTMLElement>("[data-notification-target-lookup]");
        const emailTargetField = form.querySelector<HTMLElement>("[data-notification-target-email]");
        const emailTargetLabel = form.querySelector<HTMLElement>("[data-notification-target-email-label]");
        const basicContentField = form.querySelector<HTMLElement>("[data-notification-basic-content]");
        const presentationField = form.querySelector<HTMLElement>("[data-notification-presentation]");
        const syncTargetFields = () => {
          const currentProvider = getCurrentNotificationTestProvider();
          const targetType = targetSelect instanceof HTMLSelectElement
            ? normalizePlatformNotificationTargetTypeForProvider(targetSelect.value, currentProvider)
            : platformNotificationTestTargetType;
          if (currentTargetField) currentTargetField.hidden = targetType !== "current_browser";
          if (lookupTargetField) lookupTargetField.hidden = currentProvider.channel !== "browser_push" || targetType !== "browser_subscription";
          if (emailTargetField) emailTargetField.hidden = currentProvider.channel !== "email" && targetType !== "user";
          if (emailTargetLabel) {
            emailTargetLabel.textContent = targetType === "user" ? "User email address" : "Recipient email address";
          }
          if (basicContentField) basicContentField.hidden = isPlatformNotificationTemplateProvider(currentProvider);
          if (presentationField) presentationField.hidden = currentProvider.channel !== "browser_push";
        };
        syncTargetFields();
        if (targetSelect instanceof HTMLSelectElement) {
          targetSelect.addEventListener("change", () => {
            const currentProvider = getCurrentNotificationTestProvider();
            platformNotificationTestTargetType = normalizePlatformNotificationTargetTypeForProvider(
              targetSelect.value,
              currentProvider,
            );
            if (platformNotificationTestTargetType === "current_browser") {
              platformNotificationTestBrowserSubscriptionId = "";
            }
            if (isPlatformNotificationEmailTest(platformNotificationTestTargetType)) {
              platformNotificationTestBrowserSubscriptionId = "";
            }
            platformNotificationTestParametersJson = "";
            render();
          });
        }
        const searchFieldSelect = form.elements.namedItem("subscription_search_field");
        if (searchFieldSelect instanceof HTMLSelectElement) {
          searchFieldSelect.value = platformNotificationSubscriptionSearchField;
          searchFieldSelect.addEventListener("change", () => {
            platformNotificationSubscriptionSearchField = normalizePlatformNotificationSubscriptionSearchField(searchFieldSelect.value);
          });
        }
        const searchQueryInput = form.elements.namedItem("subscription_search_query");
        if (searchQueryInput instanceof HTMLInputElement) {
          searchQueryInput.value = platformNotificationSubscriptionSearchQuery;
          searchQueryInput.addEventListener("input", () => {
            platformNotificationSubscriptionSearchQuery = searchQueryInput.value.trim();
          });
        }
        const browserSubscriptionInput = form.elements.namedItem("browser_subscription_id");
        if (browserSubscriptionInput instanceof HTMLInputElement) {
          browserSubscriptionInput.value = platformNotificationTestBrowserSubscriptionId;
          browserSubscriptionInput.placeholder = "Search and select a subscription";
        }
        const searchButton = form.querySelector<HTMLButtonElement>("[data-notification-subscription-search]");
        if (searchButton) {
          searchButton.disabled = !scope || platformNotificationSubscriptionSearchStatus === "searching";
          searchButton.textContent = platformNotificationSubscriptionSearchStatus === "searching"
            ? "Searching..."
            : "Search subscriptions";
          searchButton.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            void searchPlatformNotificationBrowserSubscriptions(form);
          });
        }
        const resultsContainer = form.querySelector<HTMLElement>("[data-notification-subscription-results]");
        // The form is still being constructed here, so it is not connected yet.
        // Paint the current search state now; async callers still reject stale,
        // disconnected forms and fall back to a full render.
        if (resultsContainer) syncPlatformNotificationSubscriptionSearchPanel(form, true);
        const refreshButton = form.querySelector<HTMLButtonElement>("[data-notification-test-refresh]");
        if (refreshButton) {
          refreshButton.disabled = !app || isBusy || platformNotificationTestTargetType !== "current_browser";
          refreshButton.textContent = platformNotificationTestStatus === "checking" ? "Checking..." : "Refresh browser";
          refreshButton.addEventListener("click", () => {
            void refreshPlatformNotificationTestContext();
          });
        }
        const submitButton = form.querySelector<HTMLButtonElement>("button[type=\"submit\"]");
        if (submitButton) {
          submitButton.disabled = !canSubmit;
          submitButton.textContent = platformNotificationTestStatus === "sending" ? "Sending..." : "Send test";
          updateNotificationTestSubmitButton();
        }
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          void sendPlatformNotificationTest(form);
        });
      }),
      createElement("p", (message) => {
        message.className = "section-muted organization-notification-test__message";
        message.textContent = platformNotificationTestMessage;
      }),
    );

    if (platformNotificationTestRequestId || platformNotificationTestCorrelationId) {
      panel.append(
        createElement("div", (meta) => {
          meta.className = "organization-notification-test__meta";
          if (platformNotificationTestRequestId) {
            meta.append(
              createElement("span", (item) => {
                item.textContent = `Request ${platformNotificationTestRequestId}`;
              }),
            );
          }
          if (platformNotificationTestCorrelationId) {
            meta.append(
              createElement("span", (item) => {
                item.textContent = `Correlation ${platformNotificationTestCorrelationId}`;
              }),
            );
          }
        }),
      );
    }
  });
}

function fillPlatformSelect(form: HTMLFormElement, name: string, values: string[], selected: string): void {
  const select = form.querySelector<HTMLSelectElement>(`select[name='${name}']`);
  if (!select) {
    return;
  }
  for (const value of values) {
    select.append(
      createElement("option", (option) => {
        option.value = value;
        option.textContent = value.replace(/_/g, " ");
        option.selected = value === selected;
      }),
    );
  }
}

function createPlatformOrganizationSelectorPanel(
  organizations: PlatformOrganization[],
  activeOrganization: PlatformOrganization | null,
): HTMLElement {
  return createElement("article", (panel) => {
    panel.className = "form-card organization-config-selector";
    panel.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap section-title-wrap--inline";
        header.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h3", (h3) => {
                h3.textContent = "Configuration";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = activeOrganization
                  ? `${activeOrganization.organization_key} defaults are loaded.`
                  : "Create a top-level organization configuration.";
              }),
            );
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "New config";
                button.addEventListener("click", () => {
                  creatingPlatformOrganization = true;
                  editingPlatformOrganizationId = null;
                  render();
                });
              }),
            );
          }),
        );
      }),
      createElement("label", (label) => {
        label.textContent = "Organization";
        label.append(
          createElement("select", (select) => {
            select.disabled = organizations.length === 0;
            if (organizations.length === 0) {
              select.append(
                createElement("option", (option) => {
                  option.value = "";
                  option.textContent = "No organizations loaded";
                }),
              );
            }
            for (const organization of organizations) {
              select.append(
                createElement("option", (option) => {
                  option.value = organization.id;
                  option.selected = !creatingPlatformOrganization && organization.id === activeOrganization?.id;
                  option.textContent = organization.name || organization.organization_key || organization.id;
                }),
              );
            }
            select.addEventListener("change", () => {
              editingPlatformOrganizationId = select.value || null;
              creatingPlatformOrganization = false;
              render();
            });
          }),
        );
      }),
    );
  });
}

function createPlatformOrganizationForm(activeOrganization: PlatformOrganization | null): HTMLElement {
  const draftSettings = activeOrganization?.settings_json ?? getDefaultPlatformOrganizationSettings();
  return createElement("form", (form) => {
    form.className = "form-card organization-config-form";
    form.innerHTML = `
      <div class="section-title-wrap">
        <h3>${activeOrganization ? "Edit organization config" : "Create organization config"}</h3>
        <p class="section-muted">Store non-secret app repository and Terraform defaults for app creation.</p>
      </div>
      <div class="grid-two">
        <label>Organization key<input name="organization_key" required placeholder="suncoast" /></label>
        <label>Name<input name="name" required placeholder="Suncoast Systems" /></label>
        <label>Status<select name="status"></select></label>
        <label>Default domain<input name="default_domain" required placeholder="suncoast.systems" /></label>
        <label>Default cloud provider<select name="default_cloud_provider"></select></label>
      </div>
      <label>Description<textarea name="description" rows="2"></textarea></label>
      <label>Settings JSON<textarea name="settings_json" rows="8" spellcheck="false"></textarea></label>
      <div class="inline-actions form-actions">
        <button type="submit">${activeOrganization ? "Save config" : "Create config"}</button>
        <button class="secondary" type="button" data-new-org>New config</button>
      </div>
    `;

    fillPlatformSelect(
      form,
      "status",
      PLATFORM_ORGANIZATION_STATUSES,
      activeOrganization?.status ?? "active",
    );
    fillPlatformSelect(
      form,
      "default_cloud_provider",
      PLATFORM_CLOUD_PROVIDERS,
      activeOrganization?.default_cloud_provider ?? platformManagementConfig.defaultCloudProvider,
    );
    setValue(form, "organization_key", activeOrganization?.organization_key ?? "suncoast");
    setValue(form, "name", activeOrganization?.name ?? "Suncoast Systems");
    setValue(form, "default_domain", activeOrganization?.default_domain ?? platformManagementConfig.defaultDomain);
    setValue(form, "description", activeOrganization?.description ?? "");
    setValue(form, "settings_json", formatJsonForForm(draftSettings));

    form.querySelector<HTMLButtonElement>("[data-new-org]")?.addEventListener("click", () => {
      creatingPlatformOrganization = true;
      editingPlatformOrganizationId = null;
      render();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void upsertPlatformOrganizationFromForm(form);
    });
  });
}

function createPlatformOrganizationPage(): HTMLElement {
  const organization = getSelectedPlatformOrganization();
  const organizations = getPlatformOrganizationOptions();
  const statusDescription = platformManagementLoading
    ? "Loading Directus organization records..."
    : "Manage top-level platform defaults used by app deployments.";

  return createElement("section", (section) => {
    section.className = "section-card organization-management-page organization-config-page";
    section.append(
      createElement("div", (titleBar) => {
        titleBar.className = "section-title-wrap section-title-wrap--inline";
        titleBar.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h2", (h2) => {
                h2.textContent = "Organization";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = statusDescription;
              }),
              createElement("div", (chips) => {
                chips.className = "inline-actions organization-status-strip";
                chips.append(
                  createPlatformChip(`${organizations.length} configs`),
                  createPlatformChip(organization?.status || "new", organization?.status === "active" ? "success" : "pending"),
                  createPlatformChip(organization?.default_domain || platformManagementConfig.defaultDomain),
                );
              }),
            );
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = platformManagementLoading;
                button.textContent = platformManagementLoading ? "Loading..." : "Reload";
                button.addEventListener("click", () => {
                  void loadPlatformManagement(true);
                });
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = platformDeploySecretsLoading || platformDeploySecretsSaving;
                button.textContent = platformDeploySecretsLoading ? "Loading secrets..." : "Deploy secrets";
                button.addEventListener("click", () => {
                  void openPlatformDeploySecretsDialog();
                });
              }),
            );
          }),
        );
      }),
    );

    if (platformManagementError) {
      section.append(
        createElement("p", (notice) => {
          notice.className = "section-muted organization-error";
          notice.textContent = platformManagementError;
        }),
      );
    }

    if (platformManagementLoading && !platformManagementLoaded) {
      section.append(createLoadingIndicator("Loading organization configuration..."));
    }

    section.append(
      createPlatformOrganizationSelectorPanel(organizations, organization),
      createPlatformOrganizationForm(organization),
    );
  });
}

function createPlatformManagementPage(): HTMLElement {
  const editingApp = getEditingPlatformApp();
  const detailApp = getSelectedPlatformDetailApp();
  const appDraft = editingApp ?? getDefaultPlatformAppDraft("");
  const runningOperations = platformAppOperations.filter(
    isPlatformOperationActive,
  );
  const sortedApps = [...platformApps].sort((left, right) => {
    const realmCompare = left.keycloak_realm.localeCompare(right.keycloak_realm);
    return realmCompare !== 0 ? realmCompare : left.app_key.localeCompare(right.app_key);
  });
  const statusDescription = platformManagementLoading
    ? "Loading Directus platform app records..."
    : platformManagementRefreshing
      ? "Refreshing app records..."
      : "Manage platform app records and queue deployment operations.";

  return createElement("section", (section) => {
    section.className = "section-card organization-management-page";
    section.append(
      createElement("div", (titleBar) => {
        titleBar.className = "section-title-wrap section-title-wrap--inline";
        titleBar.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h2", (h2) => {
                h2.textContent = "Applications";
                h2.append(createCountBadge(platformApps.length));
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = statusDescription;
              }),
              createElement("div", (chips) => {
                chips.className = "inline-actions organization-status-strip";
                chips.append(
                  createPlatformChip(`${platformApps.length} apps`),
                  createPlatformChip(`${countAppsByRealm("internal")} internal / ${countAppsByRealm("external")} external`),
                );
              }),
            );
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = platformManagementLoading;
                button.textContent = platformManagementLoading ? "Loading..." : "Reload";
                button.addEventListener("click", () => {
                  void loadPlatformManagement(true);
                });
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.textContent = "New app";
                button.addEventListener("click", () => {
                  editingPlatformAppId = null;
                  selectedPlatformAppDetailId = null;
                  platformDeploymentsPanel = "workspace";
                  render();
                });
              }),
            );
          }),
        );
      }),
    );

    if (platformManagementError) {
      section.append(
        createElement("p", (notice) => {
          notice.className = "section-muted organization-error";
          notice.textContent = platformManagementError;
        }),
      );
    }

    if (platformManagementLoading && !platformManagementLoaded) {
      section.append(createLoadingIndicator("Loading organization apps..."));
    }

    section.append(
      createPlatformSectionTabs<PlatformDeploymentsPanel>(
        [
          { id: "apps", label: "Apps", detail: `${platformApps.length}` },
          { id: "workspace", label: detailApp ? "Details" : editingApp ? "Edit" : "Create", detail: detailApp?.app_key || editingApp?.app_key || "app" },
          { id: "activity", label: "Activity", detail: `${runningOperations.length} running` },
        ],
        platformDeploymentsPanel,
        (nextPanel) => {
          platformDeploymentsPanel = nextPanel;
          render();
        },
      ),
      createElement("div", (layout) => {
        layout.className = "organization-management-grid organization-management-grid--single";
        if (platformDeploymentsPanel === "activity") {
          layout.append(createPlatformManagementActivityPanel(runningOperations));
        } else if (platformDeploymentsPanel === "workspace") {
          layout.append(createPlatformWorkspacePanel(appDraft, Boolean(editingApp), detailApp));
        } else {
          layout.append(createPlatformAppList(sortedApps));
        }
      }),
    );

    if (!platformManagementLoaded && !platformManagementLoading && !platformManagementError) {
      section.append(
        createElement("p", (p) => {
          p.className = "section-muted";
          p.textContent = "Open this page or reload to load platform app records from Directus.";
        }),
      );
    }
  });

  function countAppsByRealm(realm: PlatformRealm): number {
    return platformApps.filter((app) => app.keycloak_realm === realm).length;
  }

  function createPlatformAppList(apps: PlatformApp[]): HTMLElement {
    return createElement("article", (panel) => {
      panel.className = "record-card organization-app-list";
      panel.append(
        createElement("div", (header) => {
          header.className = "section-title-wrap section-title-wrap--inline";
          header.append(
            createElement("div", (copy) => {
              copy.append(
                createElement("h3", (h3) => {
                  h3.textContent = "Applications";
                }),
                createElement("p", (p) => {
                  p.className = "section-muted";
                  p.textContent = `${apps.length} app${apps.length === 1 ? "" : "s"} managed by Directus`;
                }),
              );
            }),
          );
        }),
      );

      if (apps.length === 0) {
        panel.append(
          createElement("p", (p) => {
            p.className = "section-muted";
            p.textContent = platformManagementLoading
              ? "Loading apps..."
              : "No platform apps found. Create the first app from the form.";
          }),
        );
        return panel;
      }

      panel.append(
        createElement("div", (list) => {
          list.className = "organization-app-list__items";
          for (const app of apps) {
            list.append(createPlatformAppCard(app));
          }
        }),
      );
    });
  }

  function createPlatformAppCard(app: PlatformApp): HTMLElement {
    const isEditing = app.id === editingPlatformAppId;
    const isSelected = app.id === selectedPlatformAppDetailId;
    const deployOperation: PlatformOperationType =
      app.deployment_status === "not_deployed" || app.deployment_status === "destroyed" ? "create" : "update";
    const isLockedForDeployment = isPlatformAppLockedForDeployment(app);
    const activeOperation = getActivePlatformOperationForApp(app.id);
    const deploymentLockLabel = getPlatformAppDeploymentLockLabel(app);
    const canDestroyResources = app.deployment_status !== "not_deployed" && app.deployment_status !== "destroyed";

    return createElement("article", (card) => {
      card.className = `record-card organization-app-card${isEditing || isSelected ? " record-card--active" : ""}`;
      card.tabIndex = 0;
      card.addEventListener("click", (event) => {
        if ((event.target as HTMLElement).closest("button,a,input,select,textarea")) {
          return;
        }
        selectedPlatformAppDetailId = app.id;
        platformDeploymentsPanel = "workspace";
        render();
      });
      card.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") {
          return;
        }
        event.preventDefault();
        selectedPlatformAppDetailId = app.id;
        platformDeploymentsPanel = "workspace";
        render();
      });
      card.append(
        createElement("header", (header) => {
          header.className = "record-card__top";
          header.append(
            createElement("h4", (h4) => {
              h4.textContent = app.display_name || app.app_key;
            }),
            createElement("div", (chips) => {
              chips.className = "inline-actions";
              chips.append(
                createPlatformChip(app.keycloak_realm),
                createPlatformChip(app.status, app.status === "active" ? "success" : app.status === "draft" ? "pending" : "warning"),
              );
              if (deploymentLockLabel) {
                chips.append(createPlatformChip(deploymentLockLabel, "warning"));
              }
            }),
          );
        }),
        createElement("div", (meta) => {
          meta.className = "record-meta";
          meta.append(
            createElement("p", (p) => {
              p.textContent = `App key: ${app.app_key} | Realm: ${app.keycloak_realm}`;
            }),
            createElement("p", (p) => {
              p.textContent = `Prod: ${app.production_url || "-"} | Preview: ${app.preview_url || "-"}`;
            }),
            createElement("p", (p) => {
              p.textContent = `Terraform: ${app.terraform_workspace_production || "-"} / ${app.terraform_workspace_preview || "-"}`;
            }),
            createElement("p", (p) => {
              p.textContent = `Last deployed: ${formatPlatformAppLastDeployed(app)} | Source version: ${getPlatformAppDeployedVersion(app) || "-"}`;
            }),
          );
          if (app.last_error) {
            meta.append(
              createElement("p", (p) => {
                p.textContent = `Last error: ${app.last_error}`;
              }),
            );
          }
        }),
        createElement("div", (actions) => {
          actions.className = "inline-actions organization-app-actions";
          actions.append(
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.disabled = isSelected;
              button.textContent = isSelected ? "Details open" : "Details";
              button.addEventListener("click", () => {
                selectedPlatformAppDetailId = app.id;
                platformDeploymentsPanel = "workspace";
                render();
              });
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.textContent = isLockedForDeployment ? "Locked" : isEditing ? "Editing" : "Edit";
              button.disabled = isEditing || isLockedForDeployment;
              button.addEventListener("click", () => {
                editingPlatformAppId = app.id;
                selectedPlatformAppDetailId = null;
                platformDeploymentsPanel = "workspace";
                render();
              });
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.disabled = isLockedForDeployment;
              button.textContent = deploymentLockLabel || (deployOperation === "create" ? "Deploy app" : "Update app");
              button.addEventListener("click", () => {
                if (deployOperation === "update") {
                  openPlatformAppConfirmationDialog(app, "update");
                  return;
                }
                void queuePlatformAppOperation(app, deployOperation);
              });
            }),
            ...(activeOperation
              ? [createElement("button", (button) => {
                button.type = "button";
                button.className = "danger";
                button.disabled = Boolean(platformOperationInFlightKey);
                button.textContent = platformOperationInFlightKey?.startsWith(`cancel:${activeOperation.id}:`)
                  ? "Canceling..."
                  : activeOperation.operation_type === "update" || activeOperation.operation_type === "redeploy"
                    ? "Cancel update"
                    : "Cancel operation";
                button.addEventListener("click", () => {
                  openPlatformAppConfirmationDialog(app, "cancel", undefined, activeOperation.id);
                });
              })]
              : []),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "danger";
              button.disabled = isLockedForDeployment;
              button.title = canDestroyResources
                ? "Destroy managed resources and remove this app"
                : "Remove this app from Applications";
              button.textContent = "Delete app";
              button.addEventListener("click", () => {
                openPlatformAppConfirmationDialog(app, "delete");
              });
            }),
          );
        }),
      );
    });
  }

  function createPlatformWorkspacePanel(
    activeApp: PlatformApp,
    isEditingApp: boolean,
    detailApp: PlatformApp | null,
  ): HTMLElement {
    return createElement("div", (forms) => {
      forms.className = "organization-forms organization-workspace-panel";
      forms.append(
        createElement("div", (toolbar) => {
          toolbar.className = "inline-actions organization-workspace-panel__toolbar";
          toolbar.append(
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.textContent = "Back to apps";
              button.addEventListener("click", () => {
                platformDeploymentsPanel = "apps";
                selectedPlatformAppDetailId = null;
                render();
              });
            }),
          );
        }),
        detailApp ? createPlatformAppDetailPanel(detailApp) : createPlatformAppForm(activeApp, isEditingApp),
      );
    });
  }

  function createPlatformAppDetailPanel(app: PlatformApp): HTMLElement {
    const deployOperation: PlatformOperationType =
      app.deployment_status === "not_deployed" || app.deployment_status === "destroyed" ? "create" : "update";
    const isLockedForDeployment = isPlatformAppLockedForDeployment(app);
    const activeOperation = getActivePlatformOperationForApp(app.id);
    const deploymentLockLabel = getPlatformAppDeploymentLockLabel(app);

    return createElement("article", (panel) => {
      panel.className = "form-card organization-app-detail";
      panel.append(
        createElement("div", (header) => {
          header.className = "section-title-wrap section-title-wrap--inline";
          header.append(
            createElement("div", (copy) => {
              copy.append(
                createElement("h3", (h3) => {
                  h3.textContent = app.display_name || app.app_key;
                }),
                createElement("p", (p) => {
                  p.className = "section-muted";
                  p.textContent = `${app.keycloak_realm}/${app.app_key}`;
                }),
              );
            }),
            createElement("div", (chips) => {
              chips.className = "inline-actions";
              chips.append(
                createPlatformChip(app.status, app.status === "active" ? "success" : app.status === "draft" ? "pending" : "warning"),
              );
              if (deploymentLockLabel) {
                chips.append(createPlatformChip(deploymentLockLabel, "warning"));
              }
            }),
          );
        }),
        createElement("div", (facts) => {
          facts.className = "organization-app-detail__facts";
          facts.append(
            createPlatformAppFact("App ID", app.id),
            createPlatformAppFact("Realm", app.keycloak_realm),
            createPlatformAppFact("Cloud provider", app.cloud_provider || "-"),
            createPlatformAppFact("Domain", app.domain || "-"),
            createPlatformAppFact("Production", app.production_url || "-"),
            createPlatformAppFact("Preview", app.preview_url || "-"),
            createPlatformAppFact("Prod hostname", app.production_hostname || "-"),
            createPlatformAppFact("Preview hostname", app.preview_hostname || "-"),
            createPlatformAppFact("Terraform", `${app.terraform_workspace_production || "-"} / ${app.terraform_workspace_preview || "-"}`),
            createPlatformAppFact("Terraform project", app.terraform_project || "-"),
            createPlatformAppFact("Auth slugs", `${app.app_auth_slug_production || "-"} / ${app.app_auth_slug_preview || "-"}`),
            createPlatformAppFact("Cache refresh", app.cache_refresh_enabled ? "enabled" : "disabled"),
            createPlatformAppFact("Prod refresh", app.production_cache_refresh_url || "-"),
            createPlatformAppFact("Preview refresh", app.preview_cache_refresh_url || "-"),
            createPlatformAppFact("Shell repo", app.template_source_repo || "-"),
            createPlatformAppFact("Template ref", app.template_ref || "-"),
            createPlatformAppFact("Template commit", app.template_commit_sha || "-"),
            createPlatformAppFact("Last deployed", formatPlatformAppLastDeployed(app)),
            createPlatformAppFact("Deployed source version", getPlatformAppDeployedVersion(app) || "-"),
          );
        }),
        createElement("div", (actions) => {
          actions.className = "inline-actions organization-app-actions";
          actions.append(
            createElement("button", (button) => {
              button.type = "button";
              button.disabled = isLockedForDeployment;
              button.textContent = isLockedForDeployment ? "Edit locked" : "Edit app";
              button.addEventListener("click", () => {
                editingPlatformAppId = app.id;
                selectedPlatformAppDetailId = null;
                platformDeploymentsPanel = "workspace";
                render();
              });
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.disabled = isLockedForDeployment;
              button.textContent = deploymentLockLabel || (deployOperation === "create" ? "Deploy app" : "Update app");
              button.addEventListener("click", () => {
                if (deployOperation === "update") {
                  openPlatformAppConfirmationDialog(app, "update");
                  return;
                }
                void queuePlatformAppOperation(app, deployOperation);
              });
            }),
            ...(activeOperation
              ? [createElement("button", (button) => {
                button.type = "button";
                button.className = "danger";
                button.disabled = Boolean(platformOperationInFlightKey);
                button.textContent = platformOperationInFlightKey?.startsWith(`cancel:${activeOperation.id}:`)
                  ? "Canceling..."
                  : activeOperation.operation_type === "update" || activeOperation.operation_type === "redeploy"
                    ? "Cancel update"
                    : "Cancel operation";
                button.addEventListener("click", () => {
                  openPlatformAppConfirmationDialog(app, "cancel", undefined, activeOperation.id);
                });
              })]
              : []),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "danger";
              button.disabled = isLockedForDeployment;
              button.textContent = "Delete app";
              button.addEventListener("click", () => {
                openPlatformAppConfirmationDialog(app, "delete");
              });
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.textContent = "Close details";
              button.addEventListener("click", () => {
                selectedPlatformAppDetailId = null;
                platformDeploymentsPanel = "apps";
                render();
              });
            }),
          );
        }),
      );

      if (app.last_error) {
        panel.append(
          createElement("p", (notice) => {
            notice.className = "section-muted organization-error";
            notice.textContent = app.last_error;
          }),
        );
      }
    });
  }

  function createPlatformAppFact(label: string, value: string): HTMLElement {
    return createElement("div", (fact) => {
      fact.className = "organization-app-detail__fact";
      fact.append(
        createElement("span", (span) => {
          span.textContent = label;
        }),
        createElement("strong", (strong) => {
          strong.textContent = value;
        }),
      );
    });
  }

  function setPlatformAppReadonlyValue(form: HTMLFormElement, name: string, value: string): void {
    setValue(form, name, value);
    const display = form.querySelector<HTMLElement>(`[data-readonly-value="${name}"]`);
    if (display) {
      display.textContent = value || "-";
      display.title = value;
    }
  }

  function createPlatformAppForm(activeApp: PlatformApp, isEditingApp: boolean): HTMLElement {
    const isLockedForDeployment = isEditingApp && isPlatformAppLockedForDeployment(activeApp);

    return createElement("form", (form) => {
      form.className = "form-card organization-app-form";
      form.innerHTML = `
        <div class="section-title-wrap">
          <h3>${isEditingApp ? "Edit application" : "Create application"}</h3>
          <p class="section-muted">${isLockedForDeployment ? "This app is deploying. Changes are locked until the active operation finishes." : "Realm controls both the site boundary and Keycloak realm. Domain and cloud provider are inherited from the organization."}</p>
        </div>
        <div class="grid-two">
          <label>App name<input name="app_key" required placeholder="customer-portal" /></label>
          <label>Realm<select name="keycloak_realm"></select></label>
          <label>Display name<input name="display_name" placeholder="Customer Portal" /></label>
          <label>App status<select name="status"></select></label>
          <label>Deployment strategy<select name="deployment_strategy"></select></label>
          <div class="organization-app-form__readonly">
            <span>Domain (from organization)</span>
            <strong data-readonly-value="domain">-</strong>
            <input name="domain" type="hidden" />
          </div>
          <label>TFE project<input name="terraform_project" placeholder="Platform Apps" /></label>
          <label>Production subdomain<input name="production_subdomain" placeholder="customer-portal" /></label>
          <label>Preview subdomain<input name="preview_subdomain" placeholder="customer-portal-preview" /></label>
          <div class="organization-app-form__readonly">
            <span>Production hostname</span>
            <strong data-readonly-value="production_hostname">-</strong>
            <input name="production_hostname" type="hidden" />
          </div>
          <div class="organization-app-form__readonly">
            <span>Preview hostname</span>
            <strong data-readonly-value="preview_hostname">-</strong>
            <input name="preview_hostname" type="hidden" />
          </div>
          <div class="organization-app-form__readonly">
            <span>Production URL</span>
            <strong data-readonly-value="production_url">-</strong>
            <input name="production_url" type="hidden" />
          </div>
          <div class="organization-app-form__readonly">
            <span>Preview URL</span>
            <strong data-readonly-value="preview_url">-</strong>
            <input name="preview_url" type="hidden" />
          </div>
          <label>Prod auth app slug<input name="app_auth_slug_production" placeholder="customer-portal" /></label>
          <label>Preview auth app slug<input name="app_auth_slug_preview" placeholder="customer-portal-preview" /></label>
          <label>Prod Terraform workspace<input name="terraform_workspace_production" placeholder="customer-portal" /></label>
          <label>Preview Terraform workspace<input name="terraform_workspace_preview" placeholder="customer-portal-preview" /></label>
          <label>GitHub repo<input name="template_source_repo" required placeholder="https://github.com/dotcomrow/cloudflare-shell-template-app.git" /></label>
          <label>Prod Git ref<input name="template_ref" placeholder="prod" /></label>
          <label>Pinned commit SHA<input name="template_commit_sha" placeholder="optional pinned commit" /></label>
          <label>Cache refresh<select name="cache_refresh_enabled"></select></label>
        </div>
        <div class="organization-app-form__readonly organization-app-form__readonly--full">
          <span>Production cache refresh URL</span>
          <strong data-readonly-value="production_cache_refresh_url">-</strong>
          <input name="production_cache_refresh_url" type="hidden" />
        </div>
        <div class="organization-app-form__readonly organization-app-form__readonly--full">
          <span>Preview cache refresh URL</span>
          <strong data-readonly-value="preview_cache_refresh_url">-</strong>
          <input name="preview_cache_refresh_url" type="hidden" />
        </div>
        <label>App config JSON<textarea name="config_json" rows="5" spellcheck="false"></textarea></label>
        <div class="inline-actions form-actions">
          <button type="submit">${isEditingApp ? "Save and update app" : "Create and deploy app"}</button>
          <button class="secondary" type="button" data-save-only>Save only</button>
          <button class="secondary" type="button" data-derive>Derive URLs</button>
          <button class="secondary" type="button" data-clear>${isEditingApp ? "Cancel edit" : "Clear"}</button>
        </div>
      `;

      fillPlatformSelect(form, "keycloak_realm", PLATFORM_REALMS, activeApp.keycloak_realm);
      fillPlatformSelect(form, "status", PLATFORM_APP_STATUSES, activeApp.status);
      fillPlatformSelect(form, "deployment_strategy", PLATFORM_DEPLOYMENT_STRATEGIES, activeApp.deployment_strategy);
      fillPlatformSelect(form, "cache_refresh_enabled", ["true", "false"], activeApp.cache_refresh_enabled ? "true" : "false");

      setValue(form, "app_key", activeApp.app_key === "app" && !isEditingApp ? "" : activeApp.app_key);
      setValue(form, "display_name", activeApp.display_name === "app" && !isEditingApp ? "" : activeApp.display_name);
      const organizationDomain = getSelectedPlatformOrganization()?.default_domain || activeApp.domain || platformManagementConfig.defaultDomain;
      setPlatformAppReadonlyValue(form, "domain", organizationDomain);
      setValue(form, "terraform_project", activeApp.terraform_project);
      setValue(form, "production_subdomain", getPlatformHostnameSubdomain(activeApp.production_hostname, organizationDomain, activeApp.app_key));
      setValue(form, "preview_subdomain", getPlatformHostnameSubdomain(activeApp.preview_hostname, organizationDomain, `${activeApp.app_key}-preview`));
      setValue(form, "app_auth_slug_production", activeApp.app_auth_slug_production);
      setValue(form, "app_auth_slug_preview", activeApp.app_auth_slug_preview);
      setValue(form, "terraform_workspace_production", activeApp.terraform_workspace_production);
      setValue(form, "terraform_workspace_preview", activeApp.terraform_workspace_preview);
      setValue(form, "template_source_repo", activeApp.template_source_repo);
      setValue(form, "template_ref", activeApp.template_ref);
      setValue(form, "template_commit_sha", activeApp.template_commit_sha);
      setValue(form, "config_json", formatJsonForForm(activeApp.config_json));

      if (isLockedForDeployment) {
        form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea").forEach((control) => {
          control.disabled = true;
        });
        form.querySelector<HTMLButtonElement>("button[type='submit']")?.setAttribute("disabled", "true");
        form.querySelector<HTMLButtonElement>("[data-save-only]")?.setAttribute("disabled", "true");
        form.querySelector<HTMLButtonElement>("[data-derive]")?.setAttribute("disabled", "true");
      }

      const deriveValues = (resetSubdomains = false, initialize = false) => {
        if (isLockedForDeployment && !initialize) {
          return;
        }
        const appKey = normalizePlatformAppKey(getValue(form, "app_key"));
        const domain = getValue(form, "domain") || platformManagementConfig.defaultDomain;
        const defaultProdHost = formatPlatformHostname(appKey, domain, platformManagementConfig.productionHostnamePattern);
        const defaultPreviewHost = formatPlatformHostname(appKey, domain, platformManagementConfig.previewHostnamePattern);
        const defaultProductionSubdomain = getPlatformHostnameSubdomain(defaultProdHost, domain, appKey);
        const defaultPreviewSubdomain = getPlatformHostnameSubdomain(defaultPreviewHost, domain, `${appKey}-preview`);
        const productionSubdomain = normalizePlatformAppKey(
          resetSubdomains ? defaultProductionSubdomain : getValue(form, "production_subdomain") || defaultProductionSubdomain,
        );
        const previewSubdomain = normalizePlatformAppKey(
          resetSubdomains ? defaultPreviewSubdomain : getValue(form, "preview_subdomain") || defaultPreviewSubdomain,
        );
        const prodHost = formatPlatformSubdomainHostname(productionSubdomain, domain);
        const previewHost = formatPlatformSubdomainHostname(previewSubdomain, domain);
        const prodUrl = `https://${prodHost}`;
        const previewUrl = `https://${previewHost}`;
        setValue(form, "app_key", appKey);
        if (!getValue(form, "display_name")) setValue(form, "display_name", appKey);
        setValue(form, "production_subdomain", productionSubdomain);
        setValue(form, "preview_subdomain", previewSubdomain);
        setPlatformAppReadonlyValue(form, "production_hostname", prodHost);
        setPlatformAppReadonlyValue(form, "preview_hostname", previewHost);
        setPlatformAppReadonlyValue(form, "production_url", prodUrl);
        setPlatformAppReadonlyValue(form, "preview_url", previewUrl);
        setValue(form, "app_auth_slug_production", appKey);
        setValue(form, "app_auth_slug_preview", `${appKey}-preview`);
        setValue(form, "terraform_workspace_production", appKey);
        setValue(form, "terraform_workspace_preview", `${appKey}-preview`);
        setPlatformAppReadonlyValue(form, "production_cache_refresh_url", buildPlatformCacheRefreshUrl(prodUrl));
        setPlatformAppReadonlyValue(form, "preview_cache_refresh_url", buildPlatformCacheRefreshUrl(previewUrl));
      };

      deriveValues(false, true);

      form.querySelector<HTMLButtonElement>("[data-derive]")?.addEventListener("click", () => {
        deriveValues(false);
      });
      form.querySelector<HTMLInputElement>("input[name='app_key']")?.addEventListener("blur", () => {
        if (!isEditingApp) {
          deriveValues(true);
        }
      });
      form.querySelector<HTMLInputElement>("input[name='production_subdomain']")?.addEventListener("blur", () => {
        deriveValues(false);
      });
      form.querySelector<HTMLInputElement>("input[name='preview_subdomain']")?.addEventListener("blur", () => {
        deriveValues(false);
      });
      form.querySelector<HTMLButtonElement>("[data-clear]")?.addEventListener("click", () => {
        editingPlatformAppId = null;
        platformDeploymentsPanel = "apps";
        render();
      });
      form.querySelector<HTMLButtonElement>("[data-save-only]")?.addEventListener("click", () => {
        if (isLockedForDeployment) {
          return;
        }
        void upsertPlatformAppFromForm(form, false);
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (isLockedForDeployment) {
          return;
        }
        if (
          isEditingApp &&
          activeApp.id &&
          activeApp.deployment_status !== "not_deployed" &&
          activeApp.deployment_status !== "destroyed"
        ) {
          openPlatformAppConfirmationDialog(activeApp, "update", () => upsertPlatformAppFromForm(form, true));
          return;
        }
        void upsertPlatformAppFromForm(form, true);
      });
    });
  }

}

function getUserPreferenceSortOrderLabel(order: UserPreferenceSortOrder): string {
  return order === "oldest_first" ? "Oldest date first" : "Newest date first";
}

function getNotificationPreferenceProviderLabel(
  key: PlatformNotificationPreferenceProviderKey | null,
  providers = getConfiguredNotificationPreferenceProviders(),
): string {
  if (!key) {
    return "None";
  }
  return getNotificationPreferenceProviderByKey(key, providers)?.label ??
    PLATFORM_NOTIFICATION_PREFERENCE_PROVIDERS.find((provider) => provider.key === key)?.label ??
    key;
}

async function saveNotificationDeviceRouting(
  target: UserNotificationDeviceTarget,
): Promise<PlatformNotificationBrowserSubscriptionRoutingResult> {
  const user = readPlatformNotificationUserHint();
  const userEmail = user.email.trim().toLocaleLowerCase();
  if (!userEmail) {
    throw new Error("Sign in again so notification devices can be matched to your email address.");
  }

  const body: Record<string, unknown> = {
    browser_push_device_target: target || "current_device",
    user_email: userEmail,
  };
  if (!target) {
    const app = getInternalOperationsNotificationApp();
    if (!app) {
      throw new Error("Load the active internal/internal app before selecting the current notification device.");
    }
    const context = await resolvePlatformBrowserNotificationContext(app, "update", true);
    if (!context.browser_push.subscription_id && !context.browser_push.browser_installation_id) {
      throw new Error("This browser does not have an active browser push subscription.");
    }
    body.browser_subscription_id = context.browser_push.subscription_id || undefined;
    body.browser_installation_id = context.browser_push.browser_installation_id || undefined;
  }

  const result = await requestPlatformAction<PlatformNotificationBrowserSubscriptionRoutingResult>(
    PLATFORM_NOTIFICATION_ACTIONS.setBrowserSubscriptionRouting,
    { body },
  );
  if (
    target === "all_devices"
    && result.selected_device_count !== result.eligible_device_count
  ) {
    throw new Error(
      `All-device routing selected ${result.selected_device_count} of ${result.eligible_device_count} eligible devices.`,
    );
  }
  return result;
}

async function saveUserPreferencesFromForm(
  form: HTMLFormElement,
  options: { automatic?: boolean } = {},
): Promise<void> {
  const saveSequence = ++preferenceSaveSequence;
  const providers = getConfiguredNotificationPreferenceProviders();
  const defaultProvider = getDefaultNotificationPreferenceProvider(providers);
  const primaryRaw = getValue(form, "notification_primary_provider").toLowerCase();
  const fallbackRaw = getValue(form, "notification_fallback_provider").toLowerCase();
  const browserPushDeviceTargetRaw = getValue(form, "notification_browser_push_device_target").toLowerCase();
  const sortRaw = getValue(form, "search_results_date_order");
  const primaryProvider = isNotificationPreferenceProviderKey(primaryRaw)
    ? getNotificationPreferenceProviderByKey(primaryRaw, providers)
    : null;
  const fallbackProvider = isNotificationPreferenceProviderKey(fallbackRaw)
    ? getNotificationPreferenceProviderByKey(fallbackRaw, providers)
    : null;
  const primaryProviderKey = primaryProvider?.key ?? defaultProvider.key;
  const fallbackProviderKey = fallbackProvider && fallbackProvider.key !== primaryProviderKey
    ? fallbackProvider.key
    : "";
  const browserPushDeviceTarget = isUserNotificationDeviceTarget(browserPushDeviceTargetRaw)
    ? browserPushDeviceTargetRaw
    : DEFAULT_USER_PREFERENCES.notifications.browserPushDeviceTarget;
  const previousBrowserPushDeviceTarget = userPreferences.notifications.browserPushDeviceTarget;
  userPreferences = {
    notifications: {
      primaryProviderKey,
      fallbackProviderKey,
      browserPushDeviceTarget,
    },
    sorting: {
      searchResultsDateOrder: isUserPreferenceSortOrder(sortRaw)
        ? sortRaw
        : DEFAULT_USER_PREFERENCES.sorting.searchResultsDateOrder,
    },
    updatedAt: nowStamp(),
  };
  platformNotificationTestProviderKey = normalizePlatformNotificationTestProviderKey(primaryProviderKey);
  platformNotificationTestTargetType = normalizePlatformNotificationTargetTypeForProvider(
    platformNotificationTestTargetType,
    getPlatformNotificationTestProvider(platformNotificationTestProviderKey),
  );

  const routingChanged = previousBrowserPushDeviceTarget !== browserPushDeviceTarget;
  const routingOutcome = await persistPreferencesIndependently(
    () => persistUserPreferences(),
    routingChanged ? () => saveNotificationDeviceRouting(browserPushDeviceTarget) : undefined,
  ).catch((error) => {
    if (saveSequence !== preferenceSaveSequence) return null;
    setToast(formatPlatformManagementError(error, "Unable to save preferences."), "error");
    render();
    return null;
  });

  if (!routingOutcome || saveSequence !== preferenceSaveSequence) {
    return;
  }

  if (routingOutcome.status === "failed") {
    preferenceBrowserSubscriptionsStatus = "error";
    preferenceBrowserSubscriptionsMessage = formatPlatformManagementError(
      routingOutcome.error,
      "Unable to save notification device routing.",
    );
    setToast(`Preferences saved, but ${preferenceBrowserSubscriptionsMessage}`, "error");
    render();
    return;
  }

  preferenceBrowserSubscriptionsStatus = "idle";
  if (routingOutcome.status === "skipped") {
    setToast(options.automatic ? "Preferences saved automatically." : "Preferences saved.", "success");
    render();
    return;
  }
  setToast(
    browserPushDeviceTarget === "all_devices"
      ? `${options.automatic ? "Preferences saved automatically." : "Preferences saved."} All ${routingOutcome.value.selected_device_count} eligible devices will receive notifications.`
      : options.automatic
        ? "Preferences and notification devices saved automatically."
        : "Preferences and notification devices saved.",
    "success",
  );
  await loadPreferenceBrowserSubscriptions(true);
}

async function resetUserPreferences(): Promise<void> {
  const previousBrowserPushDeviceTarget = userPreferences.notifications.browserPushDeviceTarget;
  userPreferences = {
    notifications: { ...DEFAULT_USER_PREFERENCES.notifications },
    sorting: { ...DEFAULT_USER_PREFERENCES.sorting },
    updatedAt: nowStamp(),
  };
  platformNotificationTestProviderKey = normalizePlatformNotificationTestProviderKey(
    userPreferences.notifications.primaryProviderKey,
  );
  platformNotificationTestTargetType = normalizePlatformNotificationTargetTypeForProvider(
    platformNotificationTestTargetType,
    getPlatformNotificationTestProvider(platformNotificationTestProviderKey),
  );

  const routingChanged = previousBrowserPushDeviceTarget !== userPreferences.notifications.browserPushDeviceTarget;
  const routingOutcome = await persistPreferencesIndependently(
    () => persistUserPreferences(),
    routingChanged ? () => saveNotificationDeviceRouting("") : undefined,
  ).catch((error) => {
    setToast(formatPlatformManagementError(error, "Unable to reset preferences."), "error");
    render();
    return null;
  });

  if (!routingOutcome) {
    return;
  }

  if (routingOutcome.status === "failed") {
    preferenceBrowserSubscriptionsStatus = "error";
    preferenceBrowserSubscriptionsMessage = formatPlatformManagementError(
      routingOutcome.error,
      "Unable to reset notification device routing.",
    );
    setToast(`Preferences reset, but ${preferenceBrowserSubscriptionsMessage}`, "error");
    render();
    return;
  }

  setToast("Preferences reset.", "success");
  preferenceBrowserSubscriptionsStatus = "idle";
  if (routingOutcome.status === "succeeded") {
    await loadPreferenceBrowserSubscriptions(true);
  }
}

function preferenceBrowserSubscriptionsFingerprint(
  subscriptions = preferenceBrowserSubscriptions,
  target = userPreferences.notifications.browserPushDeviceTarget,
): string {
  return JSON.stringify({
    target,
    subscriptions: subscriptions.map((subscription) => ({
      id: subscription.id,
      browser_installation_id: subscription.browser_installation_id,
      status: subscription.status,
      permission: subscription.permission,
      is_preferred: subscription.is_preferred,
      is_notification_target: subscription.is_notification_target,
      browser_push_device_target: subscription.browser_push_device_target,
      last_seen_at: subscription.last_seen_at,
      date_updated: subscription.date_updated,
    })),
  });
}

function refreshPreferenceBrowserSubscriptionsFromLifecycle(): void {
  if (
    state.activeView !== "preferences"
    || !activeContractRuntime
    || document.visibilityState === "hidden"
  ) {
    return;
  }
  void loadPreferenceBrowserSubscriptions(true, true);
}

function handlePreferenceBrowserSubscriptionsVisibilityChange(): void {
  if (document.visibilityState === "visible") {
    refreshPreferenceBrowserSubscriptionsFromLifecycle();
  }
}

async function loadPreferenceBrowserSubscriptions(force = false, background = false): Promise<boolean> {
  if (preferenceBrowserSubscriptionsLoading || (!force && preferenceBrowserSubscriptionsStatus === "ready")) {
    return false;
  }
  const user = readPlatformNotificationUserHint();
  const userEmail = user.email.trim().toLocaleLowerCase();
  if (!userEmail) {
    if (!background) {
      preferenceBrowserSubscriptionsStatus = "error";
      preferenceBrowserSubscriptionsMessage = "Sign in again so registered notification devices can be matched to your email address.";
      render();
    }
    return false;
  }
  preferenceBrowserSubscriptionsLoading = true;
  if (!background) {
    preferenceBrowserSubscriptionsStatus = "loading";
    preferenceBrowserSubscriptionsMessage = "Loading registered notification devices...";
    render();
  }
  try {
    const previousFingerprint = preferenceBrowserSubscriptionsFingerprint();
    const response = await requestPlatformAction<PlatformDirectusListResponse>(
      PLATFORM_NOTIFICATION_ACTIONS.browseBrowserSubscriptions,
      {
        body: {
          query: userEmail,
          field: "email",
          statuses: ["active"],
          limit: 250,
          scan_limit: 500,
        },
      },
    );
    const normalized = normalizePlatformNotificationSubscriptionBrowseResponse(response).browser_subscriptions;
    preferenceBrowserSubscriptions = normalized.filter(
      (subscription) => subscription.user_email.trim().toLocaleLowerCase() === userEmail,
    );
    preferenceBrowserSubscriptionsStatus = "ready";
    preferenceBrowserSubscriptionsMessage = preferenceBrowserSubscriptions.length
      ? `${preferenceBrowserSubscriptions.length} registered device${preferenceBrowserSubscriptions.length === 1 ? "" : "s"}.`
      : "No active browser notification devices are registered for this account.";
    if (!background || previousFingerprint !== preferenceBrowserSubscriptionsFingerprint()) {
      render();
    }
    return true;
  } catch (error) {
    if (!background) {
      preferenceBrowserSubscriptionsStatus = "error";
      preferenceBrowserSubscriptionsMessage = formatPlatformManagementError(error, "Unable to load registered notification devices.");
      render();
    }
    return false;
  } finally {
    preferenceBrowserSubscriptionsLoading = false;
  }
}

async function setPreferredNotificationDevice(subscriptionId: string): Promise<void> {
  const user = readPlatformNotificationUserHint();
  const userEmail = user.email.trim().toLocaleLowerCase();
  if (!userEmail) {
    preferenceBrowserSubscriptionsStatus = "error";
    preferenceBrowserSubscriptionsMessage = "Sign in again so your favorite device can be matched to your email address.";
    render();
    return;
  }
  preferenceBrowserSubscriptionsStatus = "loading";
  preferenceBrowserSubscriptionsMessage = "Saving favorite notification device...";
  render();
  try {
    await requestPlatformAction<unknown>(PLATFORM_NOTIFICATION_ACTIONS.setPreferredBrowserSubscription, {
      body: {
        browser_subscription_id: subscriptionId,
        user_email: userEmail,
      },
    });
    preferenceBrowserSubscriptionsStatus = "idle";
    setToast("Favorite notification device saved.", "success");
    await loadPreferenceBrowserSubscriptions(true);
  } catch (error) {
    preferenceBrowserSubscriptionsStatus = "error";
    preferenceBrowserSubscriptionsMessage = formatPlatformManagementError(error, "Unable to save the favorite notification device.");
    render();
  }
}

type SyncProbeMode = "success" | "delayed" | "retryable" | "conflict" | "idempotent" | "destructive";

function syncProbeKey(prefix: string): string {
  const suffix = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${suffix}`;
}

function buildSyncProbeOperation(mode: SyncProbeMode, deduplicationKey?: string): SyncOperation {
  const submittedAt = nowStamp();
  const common = {
    version: "1.0.0",
    payload: { mode, submittedAt },
    conflictPolicy: mode === "conflict" ? "manual" as const : "server-wins" as const,
    ...(deduplicationKey ? { deduplicationKey } : {}),
    retry: {
      maxAttempts: mode === "retryable" ? 3 : 5,
      initialDelayMs: 1000,
      maxDelayMs: 5000,
      backoffMultiplier: 2,
      retryableCodes: ["NETWORK_UNAVAILABLE", "RATE_LIMITED", "SERVICE_UNAVAILABLE", "TIMEOUT"] as ContractErrorCode[],
    },
  };
  if (mode === "idempotent" || mode === "destructive") {
    const idempotencyKey = syncProbeKey(mode);
    const execution = {
      kind: "http" as const,
      request: {
        target: "shell",
        path: "/api/sync/probe",
        method: "POST" as const,
        headers: { accept: "application/json", "content-type": "application/json" },
        body: { mode, submittedAt, demonstrationOnly: true },
        query: { mode: "success" },
        cacheMode: "bypass" as const,
      },
    };
    if (mode === "destructive") {
      return {
        ...common,
        type: "internal.sync.probe.destructive",
        execution,
        safety: "destructive",
        idempotencyKey,
        conflictPolicy: "manual",
        requiresForeground: true,
        requiresConfirmation: true,
      };
    }
    return {
      ...common,
      type: "internal.sync.probe.idempotent-write",
      execution,
      safety: "idempotent-write",
      idempotencyKey,
      requiresForeground: false,
      requiresConfirmation: false,
    };
  }
  return {
    ...common,
    type: "internal.sync.probe.read",
    execution: {
      kind: "http",
      request: {
        target: "shell",
        path: "/api/sync/probe",
        method: "GET",
        query: { mode: mode === "delayed" ? "success" : mode },
        cacheMode: "bypass",
      },
    },
    safety: "read",
    requiresForeground: false,
    requiresConfirmation: false,
    ...(mode === "delayed" ? { notBefore: new Date(Date.now() + 15_000).toISOString() } : {}),
  };
}

async function refreshContractSyncReceipts(showLoading = true): Promise<void> {
  const runtime = activeContractRuntime;
  if (!runtime || !contractCapabilityAvailable(runtime, "sync")) return;
  if (showLoading) {
    contractSyncLoading = true;
    render();
  }
  const result = await runtime.services.sync.list({ limit: 100 });
  contractSyncLoading = false;
  contractSyncLoaded = true;
  if (!result.ok) {
    contractSyncMessage = result.error.message;
  } else {
    contractSyncReceipts = result.value;
    contractSyncMessage = result.value.length === 0 ? "The current identity has no synchronization receipts." : "";
  }
  if (state.activeView === "sync-lab") render();
}

async function enqueueSyncProbe(mode: SyncProbeMode): Promise<void> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "sync");
  if (mode === "destructive" && !window.confirm(
    "Run the harmless destructive-operation simulation? The queue will require foreground execution, but the probe endpoint does not change data.",
  )) return;
  contractSyncLoading = true;
  contractSyncMessage = `Queueing ${mode} probe...`;
  render();
  const result = await runtime.services.sync.enqueue(
    buildSyncProbeOperation(mode),
    mode === "destructive" ? { confirmed: true } : undefined,
  );
  contractSyncLoading = false;
  if (!result.ok) {
    contractSyncMessage = result.error.message;
    setToast(result.error.message, "error");
  } else {
    contractSyncMessage = `Queued ${result.value.operationType} as ${result.value.operationId}.`;
    setToast(`${mode} synchronization probe queued.`, "success");
  }
  await refreshContractSyncReceipts(false);
}

async function verifySyncDeduplication(): Promise<void> {
  const runtime = requireContractRuntime();
  const deduplicationKey = syncProbeKey("dedupe");
  const operation = buildSyncProbeOperation("delayed", deduplicationKey);
  const first = await runtime.services.sync.enqueue(operation);
  const second = await runtime.services.sync.enqueue(operation);
  if (!first.ok || !second.ok) {
    const message = !first.ok ? first.error.message : !second.ok ? second.error.message : "Deduplication probe failed.";
    contractSyncMessage = message;
    setToast(message, "error");
  } else if (first.value.operationId !== second.value.operationId) {
    contractSyncMessage = "Deduplication failed: the same key produced two operation IDs.";
    setToast(contractSyncMessage, "error");
  } else {
    contractSyncMessage = `Deduplication passed with operation ${first.value.operationId}.`;
    setToast("Synchronization deduplication passed.", "success");
  }
  await refreshContractSyncReceipts(false);
}

async function flushContractSyncQueue(): Promise<void> {
  const runtime = requireContractRuntime();
  contractSyncLoading = true;
  contractSyncMessage = "Flushing eligible background operations...";
  render();
  const result = await runtime.services.sync.flush({ foreground: false });
  contractSyncLoading = false;
  contractSyncMessage = result.ok
    ? `Flush completed with ${result.value.length} processed operation${result.value.length === 1 ? "" : "s"}.`
    : result.error.message;
  if (!result.ok) setToast(result.error.message, "error");
  await refreshContractSyncReceipts(false);
}

async function cancelContractSyncOperation(operationId: string): Promise<void> {
  const result = await requireContractRuntime().services.sync.cancel(operationId);
  if (!result.ok || !result.value) {
    setToast(result.ok ? "The operation is already running or terminal." : result.error.message, "error");
  } else {
    setToast("Synchronization operation cancelled.", "success");
  }
  await refreshContractSyncReceipts(false);
}

async function retryContractSyncOperation(receipt: SyncReceipt): Promise<void> {
  if (receipt.requiresConfirmation && !window.confirm(
    `Retry ${receipt.operationType}? This operation requires a new explicit confirmation.`,
  )) return;
  const result = await requireContractRuntime().services.sync.retry(
    receipt.operationId,
    receipt.requiresConfirmation ? { confirmed: true } : undefined,
  );
  if (!result.ok) setToast(result.error.message, "error");
  else setToast("Synchronization operation queued for retry.", "success");
  await refreshContractSyncReceipts(false);
}

function syncReceiptDetail(receipt: SyncReceipt): string {
  const parts = [
    `${receipt.attemptCount} attempt${receipt.attemptCount === 1 ? "" : "s"}`,
    `submitted ${formatStamp(receipt.submittedAt)}`,
  ];
  if (receipt.nextAttemptAt) parts.push(`next ${formatStamp(receipt.nextAttemptAt)}`);
  if (receipt.completedAt) parts.push(`completed ${formatStamp(receipt.completedAt)}`);
  return parts.join(" · ");
}

function createSyncLabPage(): HTMLElement {
  if (!contractSyncLoaded && !contractSyncLoading) {
    window.queueMicrotask(() => void refreshContractSyncReceipts());
  }
  return createElement("section", (section) => {
    section.className = "section-card";
    section.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap";
        header.append(
          createElement("h2", (heading) => { heading.textContent = "PWA synchronization lab"; }),
          createElement("p", (copy) => {
            copy.className = "section-muted";
            copy.textContent = "Exercises the shell-owned durable queue without placing real administrative mutations into automatic replay.";
          }),
        );
      }),
      createElement("div", (metrics) => {
        metrics.className = "metrics-grid";
        const states: Array<SyncReceipt["state"]> = ["queued", "running", "succeeded", "failed", "conflict", "cancelled"];
        for (const receiptState of states) {
          const count = contractSyncReceipts.filter((receipt) => receipt.state === receiptState).length;
          metrics.append(createElement("article", (card) => {
            card.className = "metric-card";
            card.append(
              createElement("h3", (heading) => { heading.textContent = receiptState; }),
              createElement("p", (value) => { value.textContent = String(count); }),
            );
          }));
        }
      }),
      createElement("div", (controls) => {
        controls.className = "form-card";
        controls.append(
          createElement("h3", (heading) => { heading.textContent = "Queue probes"; }),
          createElement("p", (copy) => {
            copy.className = "section-muted";
            copy.textContent = "Use delayed work to test cancellation or close the installed app and return after fifteen seconds to test startup replay.";
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions form-actions";
            const probes: Array<{ mode: SyncProbeMode; label: string }> = [
              { mode: "success", label: "Read success" },
              { mode: "delayed", label: "Delayed read" },
              { mode: "idempotent", label: "Idempotent write" },
              { mode: "retryable", label: "Retry exhaustion" },
              { mode: "conflict", label: "Conflict" },
              { mode: "destructive", label: "Foreground simulation" },
            ];
            for (const probe of probes) {
              actions.append(createElement("button", (button) => {
                button.type = "button";
                button.className = probe.mode === "destructive" ? "danger" : "secondary";
                button.textContent = probe.label;
                button.disabled = contractSyncLoading;
                button.addEventListener("click", () => void enqueueSyncProbe(probe.mode));
              }));
            }
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Test deduplication";
                button.disabled = contractSyncLoading;
                button.addEventListener("click", () => void verifySyncDeduplication());
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Flush eligible";
                button.disabled = contractSyncLoading || activeContractNetworkSnapshot?.online === false;
                button.addEventListener("click", () => void flushContractSyncQueue());
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Refresh receipts";
                button.disabled = contractSyncLoading;
                button.addEventListener("click", () => void refreshContractSyncReceipts());
              }),
            );
          }),
          createElement("p", (status) => {
            status.className = "section-muted";
            status.setAttribute("role", "status");
            status.textContent = contractSyncLoading ? "Synchronization operation in progress..." : contractSyncMessage;
          }),
        );
      }),
      createElement("div", (list) => {
        list.className = "record-list";
        for (const receipt of contractSyncReceipts) {
          list.append(createElement("article", (card) => {
            card.className = "record-card";
            card.append(
              createElement("div", (header) => {
                header.className = "record-header";
                header.append(
                  createElement("h3", (heading) => { heading.textContent = receipt.operationType; }),
                  createElement("span", (chip) => {
                    chip.className = "chip";
                    chip.textContent = receipt.state;
                  }),
                );
              }),
              createElement("p", (detail) => {
                detail.className = "section-muted";
                detail.textContent = syncReceiptDetail(receipt);
              }),
              createElement("p", (identifier) => {
                identifier.className = "section-muted";
                identifier.textContent = receipt.operationId;
              }),
            );
            if (receipt.error) {
              const receiptError = receipt.error;
              card.append(createElement("p", (error) => {
                error.className = "organization-error";
                error.textContent = `${receiptError.code}: ${receiptError.message}`;
              }));
            }
            if (receipt.result !== undefined) {
              card.append(createElement("pre", (result) => {
                result.className = "code-block";
                result.textContent = JSON.stringify(receipt.result, null, 2);
              }));
            }
            card.append(createElement("div", (actions) => {
              actions.className = "inline-actions";
              if (["queued", "failed", "conflict"].includes(receipt.state)) {
                actions.append(createElement("button", (button) => {
                  button.type = "button";
                  button.className = "secondary";
                  button.textContent = "Cancel";
                  button.addEventListener("click", () => void cancelContractSyncOperation(receipt.operationId));
                }));
              }
              if (receipt.state === "failed" || receipt.state === "conflict") {
                actions.append(createElement("button", (button) => {
                  button.type = "button";
                  button.className = "secondary";
                  button.textContent = "Retry";
                  button.addEventListener("click", () => void retryContractSyncOperation(receipt));
                }));
              }
            }));
          }));
        }
      }),
    );
  });
}

type OperationProbeKind = "echo" | "delay" | "failure";

const TERMINAL_OPERATION_STATES = new Set<OperationReceipt["state"]>([
  "succeeded",
  "failed",
  "cancelled",
  "expired",
  "dead-lettered",
]);

const OPERATION_PROBE_TYPES = [
  "internal.operation.probe.echo",
  "internal.operation.probe.delay",
  "internal.operation.probe.failure",
  "internal.platform.app-deployment.queue",
  "internal.platform.app-destroy.queue",
  "internal.platform.notification.queue",
  "internal.platform.runtime-canary.run",
] as const;

function operationProbeKey(kind: OperationProbeKind): string {
  const suffix = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `internal-${kind}-${suffix}`;
}

function upsertContractOperationReceipt(receipt: OperationReceipt): void {
  const existingIndex = contractOperationReceipts.findIndex((entry) => entry.operationId === receipt.operationId);
  if (existingIndex >= 0) contractOperationReceipts[existingIndex] = receipt;
  else contractOperationReceipts = [receipt, ...contractOperationReceipts];
  contractOperationReceipts.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

function operationTerminalError(receipt: OperationReceipt): Error {
  if (receipt.error?.message) return new Error(`${receipt.error.code}: ${receipt.error.message}`);
  return new Error(`Operation ${receipt.operationId} ended in state ${receipt.state}.`);
}

async function awaitContractOperation(
  operationId: string,
  timeoutMs = 240_000,
): Promise<OperationReceipt> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "operations");
  const current = await runtime.services.operations.get(operationId, { signal: runtime.signal });
  if (!current.ok) throw new Error(current.error.message);
  if (current.value && TERMINAL_OPERATION_STATES.has(current.value.state)) {
    if (current.value.state !== "succeeded") throw operationTerminalError(current.value);
    return current.value;
  }

  return new Promise<OperationReceipt>((resolve, reject) => {
    let settled = false;
    let subscription: RealtimeSubscription | null = null;
    const timeout = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      void subscription?.close("operation-wait-timeout");
      reject(new Error(`Operation ${operationId} did not finish within ${Math.round(timeoutMs / 1000)} seconds.`));
    }, timeoutMs);
    const finish = (receipt: OperationReceipt) => {
      if (settled || !TERMINAL_OPERATION_STATES.has(receipt.state)) return;
      settled = true;
      window.clearTimeout(timeout);
      upsertContractOperationReceipt(receipt);
      void subscription?.close("terminal");
      if (receipt.state === "succeeded") resolve(receipt);
      else reject(operationTerminalError(receipt));
    };
    void runtime.services.operations.subscribe(operationId, finish, {
      signal: runtime.signal,
      timeoutMs: Math.min(timeoutMs, 300_000),
    }).then((result) => {
      if (settled) {
        if (result.ok) void result.value.close("already-terminal");
        return;
      }
      if (!result.ok) {
        settled = true;
        window.clearTimeout(timeout);
        reject(new Error(result.error.message));
        return;
      }
      subscription = result.value;
    });
  });
}

async function submitPlatformContractOperation(
  request: OperationRequest,
  options?: { confirmed?: boolean; timeoutMs?: number },
): Promise<OperationReceipt> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "operations");
  const submitted = await runtime.services.operations.submit(request, {
    signal: runtime.signal,
    confirmed: options?.confirmed,
  });
  if (!submitted.ok) throw new Error(submitted.error.message);
  upsertContractOperationReceipt(submitted.value);
  if (TERMINAL_OPERATION_STATES.has(submitted.value.state)) {
    if (submitted.value.state !== "succeeded") throw operationTerminalError(submitted.value);
    return submitted.value;
  }
  return awaitContractOperation(submitted.value.operationId, options?.timeoutMs);
}

async function startContractOperationsWatch(): Promise<void> {
  if (activeContractOperationsWatch) return;
  const runtime = activeContractRuntime;
  if (!runtime || !contractCapabilityAvailable(runtime, "operations")) return;
  const result = await runtime.services.operations.watch((receipt) => {
    upsertContractOperationReceipt(receipt);
    if (state.activeView === "operations-lab") render();
  }, {
    operationTypes: [...OPERATION_PROBE_TYPES],
    includeTerminal: true,
    emitInitial: true,
    limit: 25,
    signal: runtime.signal,
  });
  if (!result.ok) {
    contractOperationsMessage = result.error.message;
    if (state.activeView === "operations-lab") render();
    return;
  }
  if (activeContractRuntime !== runtime) {
    await result.value.close("runtime-replaced");
    return;
  }
  activeContractOperationsWatch = result.value;
}

async function refreshContractOperationReceipts(showLoading = true, append = false): Promise<void> {
  const runtime = activeContractRuntime;
  if (!runtime || !contractCapabilityAvailable(runtime, "operations")) return;
  if (showLoading) {
    contractOperationsLoading = true;
    render();
  }
  const result = await runtime.services.operations.listPage({
    operationTypes: [...OPERATION_PROBE_TYPES],
    includeTerminal: true,
    limit: 50,
    ...(append && contractOperationsNextCursor ? { cursor: contractOperationsNextCursor } : {}),
  });
  contractOperationsLoading = false;
  contractOperationsLoaded = true;
  if (!result.ok) {
    contractOperationsMessage = result.error.message;
  } else {
    if (!append) contractOperationReceipts = [];
    for (const receipt of result.value.items) upsertContractOperationReceipt(receipt);
    contractOperationsNextCursor = result.value.nextCursor;
    contractOperationsHasMore = result.value.hasMore;
    contractOperationsMessage = contractOperationReceipts.length === 0
      ? "The current identity has no Kafka-backed operation receipts."
      : "";
  }
  if (state.activeView === "operations-lab") render();
}

async function submitContractOperationProbe(kind: OperationProbeKind): Promise<void> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "operations");
  contractOperationActionInFlight = true;
  contractOperationsMessage = `Submitting ${kind} operation...`;
  syncContractDirtyState();
  render();
  const idempotencyKey = operationProbeKey(kind);
  const correlationId = idempotencyKey;
  const request: OperationRequest = kind === "echo"
    ? {
        type: "internal.operation.probe.echo",
        version: "1.0.0",
        payload: { message: "Contract 0.6.0 operation probe", submittedAt: nowStamp() },
        idempotencyKey,
        correlationId,
        resource: { kind: "internal.operation-probe", id: idempotencyKey, displayName: "Echo success probe" },
        metadata: { probe_kind: kind, initiated_from: "operations-lab", contract_protocol: "1.7.0" },
      }
    : kind === "delay"
      ? {
          type: "internal.operation.probe.delay",
          version: "1.0.0",
          payload: { delay_seconds: 15, value: "Cancelable delayed operation probe", submittedAt: nowStamp() },
          idempotencyKey,
          correlationId,
          resource: { kind: "internal.operation-probe", id: idempotencyKey, displayName: "Cancelable delay probe" },
          metadata: { probe_kind: kind, initiated_from: "operations-lab", contract_protocol: "1.7.0" },
        }
      : {
          type: "internal.operation.probe.failure",
          version: "1.0.0",
          payload: { message: "Expected operation failure for retry validation", submittedAt: nowStamp() },
          idempotencyKey,
          correlationId,
          resource: { kind: "internal.operation-probe", id: idempotencyKey, displayName: "Expected failure probe" },
          metadata: { probe_kind: kind, initiated_from: "operations-lab", contract_protocol: "1.7.0" },
        };
  const result = await runtime.services.operations.submit(request);
  contractOperationActionInFlight = false;
  syncContractDirtyState();
  if (!result.ok) {
    contractOperationsMessage = result.error.message;
    setToast(result.error.message, "error");
  } else {
    upsertContractOperationReceipt(result.value);
    contractOperationsMessage = `Submitted ${result.value.operationType} as ${result.value.operationId}.`;
    setToast(`${kind} operation accepted.`, "success");
  }
  render();
}

async function cancelContractOperation(operationId: string): Promise<void> {
  contractOperationActionInFlight = true;
  syncContractDirtyState();
  render();
  const result = await requireContractRuntime().services.operations.cancel(operationId);
  contractOperationActionInFlight = false;
  syncContractDirtyState();
  if (!result.ok) setToast(result.error.message, "error");
  else {
    upsertContractOperationReceipt(result.value);
    setToast("Operation cancellation requested.", "success");
  }
  await refreshContractOperationReceipts(false);
}

async function retryContractOperation(operationId: string): Promise<void> {
  contractOperationActionInFlight = true;
  syncContractDirtyState();
  render();
  const result = await requireContractRuntime().services.operations.retry(operationId);
  contractOperationActionInFlight = false;
  syncContractDirtyState();
  if (!result.ok) setToast(result.error.message, "error");
  else {
    upsertContractOperationReceipt(result.value);
    setToast("Operation queued for retry.", "success");
  }
  await refreshContractOperationReceipts(false);
}

function operationReceiptDetail(receipt: OperationReceipt): string {
  const parts = [
    `${receipt.attemptCount}/${receipt.maxAttempts} attempts`,
    `priority ${receipt.priority}`,
    `submitted ${formatStamp(receipt.submittedAt)}`,
  ];
  if (receipt.completedAt) parts.push(`completed ${formatStamp(receipt.completedAt)}`);
  if (receipt.resultExpiresAt) parts.push(`result retained until ${formatStamp(receipt.resultExpiresAt)}`);
  if (receipt.resource) parts.push(`${receipt.resource.kind} ${receipt.resource.displayName || receipt.resource.id}`);
  return parts.join(" · ");
}

function createOperationsLabPage(): HTMLElement {
  if (!contractOperationsLoaded && !contractOperationsLoading) {
    window.queueMicrotask(() => void refreshContractOperationReceipts());
  }
  return createElement("section", (section) => {
    section.className = "section-card";
    section.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap";
        header.append(
          createElement("h2", (heading) => { heading.textContent = "PWA operations lab"; }),
          createElement("p", (copy) => {
            copy.className = "section-muted";
            copy.textContent = "Observes contract-authorized durable probes and real platform commands through GraphQL, the transactional outbox, Kafka, isolated worker groups, and the response writer.";
          }),
        );
      }),
      createElement("div", (metrics) => {
        metrics.className = "metrics-grid";
        const states: Array<OperationReceipt["state"]> = [
          "accepted",
          "queued",
          "running",
          "cancel-requested",
          "succeeded",
          "failed",
          "cancelled",
          "expired",
          "dead-lettered",
        ];
        for (const operationState of states) {
          const count = contractOperationReceipts.filter((receipt) => receipt.state === operationState).length;
          metrics.append(createElement("article", (card) => {
            card.className = "metric-card";
            card.append(
              createElement("h3", (heading) => { heading.textContent = operationState; }),
              createElement("p", (value) => { value.textContent = String(count); }),
            );
          }));
        }
      }),
      createElement("div", (controls) => {
        controls.className = "form-card";
        controls.append(
          createElement("h3", (heading) => { heading.textContent = "Durable operation reference"; }),
          createElement("p", (copy) => {
            copy.className = "section-muted";
            copy.textContent = "Echo validates completion, delay provides a cancellation window, and expected failure creates a retryable receipt. App deploy/destroy, notification queueing, and runtime canaries submitted elsewhere in the MFE appear in the same resource-aware live stream and paginated history.";
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions form-actions";
            const probes: Array<{ kind: OperationProbeKind; label: string }> = [
              { kind: "echo", label: "Echo success" },
              { kind: "delay", label: "Delayed operation" },
              { kind: "failure", label: "Expected failure" },
            ];
            for (const probe of probes) {
              actions.append(createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = probe.label;
                button.disabled = contractOperationActionInFlight || activeContractNetworkSnapshot?.online === false;
                button.addEventListener("click", () => void submitContractOperationProbe(probe.kind));
              }));
            }
            actions.append(createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.textContent = "Refresh receipts";
              button.disabled = contractOperationsLoading || contractOperationActionInFlight;
              button.addEventListener("click", () => void refreshContractOperationReceipts());
            }));
            if (contractOperationsHasMore) {
              actions.append(createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Load older receipts";
                button.disabled = contractOperationsLoading || contractOperationActionInFlight;
                button.addEventListener("click", () => void refreshContractOperationReceipts(true, true));
              }));
            }
          }),
          createElement("p", (status) => {
            status.className = "section-muted";
            status.setAttribute("role", "status");
            status.textContent = contractOperationsLoading ? "Loading operation receipts..." : contractOperationsMessage;
          }),
        );
      }),
      createElement("div", (list) => {
        list.className = "record-list";
        for (const receipt of contractOperationReceipts) {
          list.append(createElement("article", (card) => {
            card.className = "record-card";
            card.append(
              createElement("div", (header) => {
                header.className = "record-header";
                header.append(
                  createElement("h3", (heading) => { heading.textContent = receipt.operationType; }),
                  createElement("span", (chip) => { chip.className = "chip"; chip.textContent = receipt.state; }),
                );
              }),
              createElement("p", (detail) => { detail.className = "section-muted"; detail.textContent = operationReceiptDetail(receipt); }),
              createElement("p", (identifier) => { identifier.className = "section-muted"; identifier.textContent = receipt.operationId; }),
            );
            if (receipt.progress) {
              const receiptProgress = receipt.progress;
              card.append(createElement("p", (progress) => {
                progress.className = "section-muted";
                const progressParts = [
                  `Progress ${receiptProgress.percent ?? 0}%`,
                  receiptProgress.phase,
                  receiptProgress.current !== undefined && receiptProgress.total !== undefined
                    ? `${receiptProgress.current}/${receiptProgress.total}${receiptProgress.unit ? ` ${receiptProgress.unit}` : ""}`
                    : "",
                  receiptProgress.message ?? "Updated",
                ].filter(Boolean);
                progress.textContent = progressParts.join(" · ");
              }));
            }
            if (receipt.error) {
              const receiptError = receipt.error;
              card.append(createElement("p", (error) => {
                error.className = "organization-error";
                error.textContent = `${receiptError.code}: ${receiptError.message}`;
              }));
            }
            if (receipt.result !== undefined) {
              card.append(createElement("pre", (result) => { result.className = "code-block"; result.textContent = JSON.stringify(receipt.result, null, 2); }));
            }
            if (receipt.children) {
              const children = receipt.children;
              card.append(createElement("p", (summary) => {
                summary.className = "section-muted";
                summary.textContent = `Children ${children.total} · ${children.active} active · ${children.succeeded} succeeded · ${children.failed} failed · ${children.cancelled} cancelled`;
              }));
            }
            if (receipt.warnings?.length) {
              for (const warning of receipt.warnings) {
                card.append(createElement("p", (message) => {
                  message.className = "organization-error";
                  message.textContent = `${warning.code}: ${warning.message}`;
                }));
              }
            }
            if (receipt.links?.length) {
              card.append(createElement("div", (links) => {
                links.className = "inline-actions";
                for (const link of receipt.links ?? []) {
                  links.append(createElement("a", (anchor) => {
                    anchor.href = link.href;
                    anchor.textContent = link.label || link.rel;
                    anchor.rel = "noreferrer";
                  }));
                }
              }));
            }
            card.append(createElement("div", (actions) => {
              actions.className = "inline-actions";
              if (receipt.availableActions?.includes("cancel")) {
                actions.append(createElement("button", (button) => {
                  button.type = "button";
                  button.className = "secondary";
                  button.textContent = "Cancel";
                  button.disabled = contractOperationActionInFlight;
                  button.addEventListener("click", () => void cancelContractOperation(receipt.operationId));
                }));
              }
              if (receipt.availableActions?.includes("retry")) {
                actions.append(createElement("button", (button) => {
                  button.type = "button";
                  button.className = "secondary";
                  button.textContent = "Retry";
                  button.disabled = contractOperationActionInFlight;
                  button.addEventListener("click", () => void retryContractOperation(receipt.operationId));
                }));
              }
            }));
          }));
        }
      }),
    );
  });
}

async function startContractRealtimeProbe(): Promise<void> {
  const runtime = requireContractRuntime();
  requireContractCapability(runtime, "realtime");
  if (activeContractRealtimeSubscription || contractRealtimeConnecting) return;
  contractRealtimeConnecting = true;
  contractRealtimeState = "connecting";
  contractRealtimeMessage = "Opening the shell-owned realtime connection...";
  render();
  const result = await runtime.services.realtime.subscribe<JsonObject>({
    target: "platform-graphql",
    transport: "graphql-ws",
    channel: "InternalRealtimeProbe",
    operationName: "InternalRealtimeProbe",
    document: `
      subscription InternalRealtimeProbe {
        graphql_client_async_messages(order_by: {updated_at: desc}, limit: 1) {
          request_id status operation_type updated_at
        }
      }
    `,
    onData(payload) {
      contractRealtimeMessages = [payload, ...contractRealtimeMessages].slice(0, 20);
      contractRealtimeMessage = `Received ${contractRealtimeMessages.length} live event${contractRealtimeMessages.length === 1 ? "" : "s"} in this session.`;
      if (state.activeView === "realtime-lab") render();
    },
    onStateChange(nextState) {
      contractRealtimeState = nextState;
      if (nextState === "failed" || nextState === "closed") activeContractRealtimeSubscription = null;
      if (state.activeView === "realtime-lab") render();
    },
    onError(error) {
      contractRealtimeMessage = `${error.code}: ${error.message}`;
      if (state.activeView === "realtime-lab") render();
    },
    options: { timeoutMs: 15_000 },
  });
  contractRealtimeConnecting = false;
  if (!result.ok) {
    contractRealtimeState = "failed";
    contractRealtimeMessage = result.error.message;
    setToast(result.error.message, "error");
  } else {
    activeContractRealtimeSubscription = result.value;
    contractRealtimeState = result.value.getState();
    runtime.services.telemetry.event("mfe.internal.operations.contract_realtime_probe_started", {
      transport: "graphql-ws",
      channel: "InternalRealtimeProbe",
    });
  }
  if (state.activeView === "realtime-lab") render();
}

async function stopContractRealtimeProbe(): Promise<void> {
  const subscription = activeContractRealtimeSubscription;
  activeContractRealtimeSubscription = null;
  if (subscription) await subscription.close("user-requested");
  contractRealtimeState = "closed";
  contractRealtimeMessage = "Realtime probe stopped. Previously received events remain visible below.";
  if (state.activeView === "realtime-lab") render();
}

function realtimePayloadDetail(payload: JsonValue): string {
  const record = asRecord(payload);
  if (!record) return typeof payload === "string" ? payload : JSON.stringify(payload);
  const rows = Array.isArray(record.graphql_client_async_messages)
    ? record.graphql_client_async_messages
    : [];
  if (rows.length > 0) {
    const latest = asRecord(rows[0]) ?? {};
    return [asString(latest.operation_type), asString(latest.status), asString(latest.updated_at)]
      .filter(Boolean)
      .join(" · ");
  }
  return [asString(record.kind) || "message", asString(record.serverTime)].filter(Boolean).join(" · ");
}

function createRealtimeLabPage(): HTMLElement {
  return createElement("section", (section) => {
    section.className = "section-card";
    section.append(
      createElement("div", (header) => {
        header.className = "section-title-wrap";
        header.append(
          createElement("h2", (heading) => { heading.textContent = "PWA realtime lab"; }),
          createElement("p", (copy) => {
            copy.className = "section-muted";
            copy.textContent = "Exercises a manifest-allowlisted, shell-owned live connection without exposing connection URLs or credentials to the MFE.";
          }),
        );
      }),
      createElement("div", (metrics) => {
        metrics.className = "metrics-grid";
        metrics.append(
          createElement("article", (card) => {
            card.className = "metric-card";
            card.append(
              createElement("h3", (heading) => { heading.textContent = "Connection"; }),
              createElement("p", (value) => { value.textContent = contractRealtimeState; }),
            );
          }),
          createElement("article", (card) => {
            card.className = "metric-card";
            card.append(
              createElement("h3", (heading) => { heading.textContent = "Events"; }),
              createElement("p", (value) => { value.textContent = String(contractRealtimeMessages.length); }),
            );
          }),
        );
      }),
      createElement("div", (controls) => {
        controls.className = "form-card";
        controls.append(
          createElement("h3", (heading) => { heading.textContent = "Live event probe"; }),
          createElement("p", (copy) => {
            copy.className = "section-muted";
            copy.textContent = "The manifest permits only the declared platform GraphQL subscription. It is multiplexed through the shell-owned shared WebSocket with bounded reconnect and payload limits.";
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions form-actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = contractRealtimeConnecting ? "Connecting..." : "Start realtime";
                button.disabled = contractRealtimeConnecting || activeContractRealtimeSubscription !== null;
                button.addEventListener("click", () => void startContractRealtimeProbe());
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Stop realtime";
                button.disabled = activeContractRealtimeSubscription === null;
                button.addEventListener("click", () => void stopContractRealtimeProbe());
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Clear events";
                button.disabled = contractRealtimeMessages.length === 0;
                button.addEventListener("click", () => {
                  contractRealtimeMessages = [];
                  contractRealtimeMessage = "Event history cleared; the active connection remains open.";
                  render();
                });
              }),
            );
          }),
          createElement("p", (status) => {
            status.className = "section-muted";
            status.setAttribute("role", "status");
            status.textContent = contractRealtimeMessage;
          }),
        );
      }),
      createElement("div", (list) => {
        list.className = "record-list";
        for (const payload of contractRealtimeMessages) {
          list.append(createElement("article", (card) => {
            card.className = "record-card";
            card.append(
              createElement("h3", (heading) => { heading.textContent = realtimePayloadDetail(payload); }),
              createElement("pre", (body) => {
                body.className = "code-block";
                body.textContent = JSON.stringify(payload, null, 2);
              }),
            );
          }));
        }
      }),
    );
  });
}

function createPreferencesPage(): HTMLElement {
  const providers = getConfiguredNotificationPreferenceProviders();
  const defaultProvider = getDefaultNotificationPreferenceProvider(providers);
  const resolvedPreferences = resolveNotificationPreferences();
  const userHint = readPlatformNotificationUserHint();
  const primaryProviderKey = getNotificationPreferenceProviderByKey(
    userPreferences.notifications.primaryProviderKey,
    providers,
  )?.key ?? defaultProvider.key;
  const fallbackProviderKey = getNotificationPreferenceProviderByKey(
    userPreferences.notifications.fallbackProviderKey,
    providers,
  )?.key ?? "";

  if (preferenceBrowserSubscriptionsStatus === "idle") {
    window.queueMicrotask(() => void loadPreferenceBrowserSubscriptions());
  }

  return createElement("section", (section) => {
    section.className = "section-card preferences-page";
    section.append(
      createElement("div", (titleWrap) => {
        titleWrap.className = "section-title-wrap";
        titleWrap.append(
          createElement("h2", (heading) => {
            heading.textContent = "Preferences";
          }),
          createElement("p", (copy) => {
            copy.className = "section-muted";
            copy.textContent = userHint.display_name || userHint.email
              ? `${userHint.display_name || userHint.email} notification routing is stored on registered device records.`
              : "Notification routing is stored on registered device records.";
          }),
        );
      }),
      createElement("div", (summaryGrid) => {
        summaryGrid.className = "metrics-grid preferences-summary";
        summaryGrid.append(
          createElement("article", (card) => {
            card.className = "metric-card preferences-summary__card";
            card.append(
              createElement("h3", (heading) => {
                heading.textContent = "Notification order";
              }),
              createElement("p", (value) => {
                value.textContent = resolvedPreferences.provider_order
                  .map((key) => getNotificationPreferenceProviderLabel(key, providers))
                  .join(" -> ") || getNotificationPreferenceProviderLabel(primaryProviderKey, providers);
              }),
              createElement("p", (detail) => {
                detail.className = "section-muted";
                detail.textContent = resolvedPreferences.fallback_provider_key
                  ? `Fallback ${getNotificationPreferenceProviderLabel(resolvedPreferences.fallback_provider_key, providers)}`
                  : "No fallback selected";
              }),
            );
          }),
          createElement("article", (card) => {
            card.className = "metric-card preferences-summary__card";
            card.append(
              createElement("h3", (heading) => {
                heading.textContent = "Browser push devices";
              }),
              createElement("p", (value) => {
                value.textContent = getUserNotificationDeviceTargetLabel(
                  userPreferences.notifications.browserPushDeviceTarget,
                );
              }),
              createElement("p", (detail) => {
                detail.className = "section-muted";
                detail.textContent = userPreferences.notifications.browserPushDeviceTarget === "all_devices"
                  ? "Each notification is sent to every active registered device"
                  : userPreferences.notifications.browserPushDeviceTarget === "favorite_device"
                    ? "Notifications are routed to the selected favorite device"
                    : "Notifications are routed to the device making the request";
              }),
            );
          }),
          createElement("article", (card) => {
            card.className = "metric-card preferences-summary__card";
            card.append(
              createElement("h3", (heading) => {
                heading.textContent = "Date sorting";
              }),
              createElement("p", (value) => {
                value.textContent = getUserPreferenceSortOrderLabel(userPreferences.sorting.searchResultsDateOrder);
              }),
              createElement("p", (detail) => {
                detail.className = "section-muted";
                detail.textContent = userPreferences.updatedAt
                  ? `Saved ${formatStamp(userPreferences.updatedAt)}`
                  : "Not saved yet";
              }),
            );
          }),
        );
      }),
      createElement("div", (devices) => {
        devices.className = "form-card preferences-form";
        devices.append(
          createElement("div", (header) => {
            header.className = "section-title-wrap";
            header.append(
              createElement("h3", (heading) => {
                heading.textContent = "Registered notification devices";
              }),
              createElement("p", (copy) => {
                copy.className = "section-muted";
                copy.textContent = "Choose a favorite here, then select current, favorite, or all devices in Notifications below. The default current-device option follows the registered browser making the request.";
              }),
            );
          }),
          createElement("p", (status) => {
            status.className = "section-muted";
            status.textContent = preferenceBrowserSubscriptionsMessage || "Loading registered notification devices...";
          }),
          createElement("div", (list) => {
            list.className = "preferences-provider-list";
            for (const subscription of preferenceBrowserSubscriptions) {
              list.append(createElement("article", (device) => {
                device.className = "preferences-provider";
                const label = subscription.user_agent || subscription.browser_installation_id || subscription.id;
                const deviceMarkers = [
                  subscription.is_preferred ? "favorite" : "",
                  subscription.is_notification_target ? "receives notifications" : "",
                ].filter(Boolean);
                device.append(
                  createElement("strong", (name) => {
                    name.textContent = deviceMarkers.length ? `${label} (${deviceMarkers.join(", ")})` : label;
                  }),
                  createElement("span", (detail) => {
                    detail.textContent = [subscription.user_email, subscription.browser_installation_id, subscription.last_seen_at ? `Last seen ${formatStamp(subscription.last_seen_at)}` : ""]
                      .filter(Boolean)
                      .join(" · ");
                  }),
                );
                if (!subscription.is_preferred) {
                  device.append(createElement("button", (button) => {
                    button.type = "button";
                    button.className = "secondary";
                    button.textContent = "Make favorite";
                    button.disabled = preferenceBrowserSubscriptionsStatus === "loading";
                    button.addEventListener("click", () => void setPreferredNotificationDevice(subscription.id));
                  }));
                }
              }));
            }
          }),
        );
      }),
      createElement("form", (form) => {
        form.className = "form-card preferences-form";
        form.noValidate = true;
        form.append(
          createElement("div", (header) => {
            header.className = "section-title-wrap";
            header.append(
              createElement("h3", (heading) => {
                heading.textContent = "Notifications";
              }),
              createElement("p", (copy) => {
                copy.className = "section-muted";
                copy.textContent = "Changes save automatically. Queued notification work reads this order before selecting delivery channels.";
              }),
            );
          }),
          createElement("div", (grid) => {
            grid.className = "grid-two";
            grid.append(
              createElement("label", (label) => {
                label.textContent = "First method";
                label.append(
                  createElement("select", (select) => {
                    select.name = "notification_primary_provider";
                    for (const provider of providers) {
                      select.append(
                        createElement("option", (option) => {
                          option.value = provider.key;
                          option.selected = provider.key === primaryProviderKey;
                          option.textContent = provider.label;
                        }),
                      );
                    }
                    if (providers.length === 0) {
                      select.append(
                        createElement("option", (option) => {
                          option.value = defaultProvider.key;
                          option.textContent = defaultProvider.label;
                        }),
                      );
                    }
                  }),
                );
              }),
              createElement("label", (label) => {
                label.textContent = "Fallback";
                label.append(
                  createElement("select", (select) => {
                    select.name = "notification_fallback_provider";
                    const appendFallbackOptions = (primaryValue: string, selectedValue: string) => {
                      select.textContent = "";
                      select.append(
                        createElement("option", (option) => {
                          option.value = "";
                          option.textContent = "No fallback";
                          option.selected = !selectedValue || selectedValue === primaryValue;
                        }),
                      );
                      for (const provider of providers) {
                        if (provider.key === primaryValue) {
                          continue;
                        }
                        select.append(
                          createElement("option", (option) => {
                            option.value = provider.key;
                            option.selected = provider.key === selectedValue;
                            option.textContent = provider.label;
                          }),
                        );
                      }
                    };
                    appendFallbackOptions(primaryProviderKey, fallbackProviderKey);
                    form.addEventListener("change", (event) => {
                      const target = event.target;
                      if (!(target instanceof HTMLSelectElement) || target.name !== "notification_primary_provider") {
                        return;
                      }
                      appendFallbackOptions(target.value, select.value);
                    });
                  }),
                );
              }),
              createElement("label", (label) => {
                label.textContent = "Browser push devices";
                label.append(
                  createElement("select", (select) => {
                    select.name = "notification_browser_push_device_target";
                    for (const optionDefinition of [
                      { value: "", label: "Current device (default)" },
                      { value: "favorite_device", label: "Favorite device" },
                      { value: "all_devices", label: "ALL devices" },
                    ] as const) {
                      select.append(
                        createElement("option", (option) => {
                          option.value = optionDefinition.value;
                          option.selected = optionDefinition.value === userPreferences.notifications.browserPushDeviceTarget;
                          option.textContent = optionDefinition.label;
                        }),
                      );
                    }
                  }),
                  createElement("span", (help) => {
                    help.className = "section-muted";
                    help.textContent = "ALL sends each browser notification to every active registered device for the user.";
                  }),
                );
              }),
            );
          }),
          createElement("div", (providerList) => {
            providerList.className = "preferences-provider-list";
            for (const provider of providers) {
              providerList.append(
                createElement("article", (providerCard) => {
                  providerCard.className = "preferences-provider";
                  providerCard.append(
                    createElement("strong", (name) => {
                      name.textContent = provider.label;
                    }),
                    createElement("span", (detail) => {
                      detail.textContent = `${provider.channel.replace(/_/g, " ")} · ${provider.summary}`;
                    }),
                  );
                }),
              );
            }
          }),
          createElement("div", (header) => {
            header.className = "section-title-wrap preferences-form__section";
            header.append(
              createElement("h3", (heading) => {
                heading.textContent = "Sorting";
              }),
            );
          }),
          createElement("div", (grid) => {
            grid.className = "grid-two";
            grid.append(
              createElement("label", (label) => {
                label.textContent = "Search results date order";
                label.append(
                  createElement("select", (select) => {
                    select.name = "search_results_date_order";
                    for (const order of ["newest_first", "oldest_first"] as const) {
                      select.append(
                        createElement("option", (option) => {
                          option.value = order;
                          option.selected = order === userPreferences.sorting.searchResultsDateOrder;
                          option.textContent = getUserPreferenceSortOrderLabel(order);
                        }),
                      );
                    }
                  }),
                );
              }),
            );
          }),
          createElement("div", (actions) => {
            actions.className = "inline-actions form-actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "submit";
                button.textContent = "Save preferences";
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Reset";
                button.addEventListener("click", () => {
                  void resetUserPreferences();
                });
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Notification tests";
                button.addEventListener("click", () => {
                  setView("notifications");
                });
              }),
            );
          }),
        );
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          void saveUserPreferencesFromForm(form);
        });
        form.addEventListener("change", (event) => {
          if (!(event.target instanceof HTMLSelectElement)) return;
          void saveUserPreferencesFromForm(form, { automatic: true });
        });
      }),
    );
  });
}

function createOverviewPage(): HTMLElement {
  const internalAccounts = state.authGatewayAccounts.internal;
  const externalAccounts = state.authGatewayAccounts.external;
  const totalAccounts = internalAccounts.length + externalAccounts.length;
  const publishedToProd = state.mfeCatalog.filter((entry) => Boolean(entry.latest_version_prod)).length;
  const publishedToPreview = state.mfeCatalog.filter((entry) => Boolean(entry.latest_version_preview)).length;

  return createElement("section", (section) => {
    section.className = "section-card section-card--compact";
    section.append(
      createElement("div", (titleWrap) => {
        titleWrap.className = "section-title-wrap";
        const heading = createElement("h2", (h2) => {
          h2.textContent = "Overview";
        });
        const desc = createElement("p", (p) => {
          p.className = "section-muted";
          p.textContent = "Quick glance at internal accounts and deployed MFEs.";
        });
        titleWrap.append(heading, desc);
      }),
      createElement("div", (grid) => {
        grid.className = "metrics-grid";

        grid.append(
          createElement("article", (card) => {
            card.className = "metric-card";
            card.append(
              createElement("h3", (h3) => {
                h3.textContent = "Total auth accounts";
              }),
              createElement("p", (p) => {
                p.textContent = String(totalAccounts);
              }),
            );
            card.append(createElement("p", (p) => {
              p.className = "section-muted";
              p.textContent = `Internal ${internalAccounts.length} · External ${externalAccounts.length}`;
            }));
          }),
          createElement("article", (card) => {
            card.className = "metric-card";
            card.append(
              createElement("h3", (h3) => {
                h3.textContent = "MFEs managed";
              }),
              createElement("p", (p) => {
                p.textContent = String(state.mfeCatalog.length);
              }),
            );
            card.append(createElement("p", (p) => {
              p.className = "section-muted";
              p.textContent = `${publishedToProd} prod, ${publishedToPreview} preview`;
            }));
          }),
          createElement("article", (card) => {
            card.className = "metric-card";
            card.append(
              createElement("h3", (h3) => {
                h3.textContent = "Quick nav";
              }),
              createElement("p", (p) => {
                p.textContent = "Auth + MFE control available";
              }),
            );
            const actions = createElement("div", (actionWrap) => {
              actionWrap.className = "inline-actions";
              actionWrap.append(
                createElement("button", (button) => {
                  button.type = "button";
                  button.className = "secondary";
                  button.textContent = "Auth Gateways";
                  button.addEventListener("click", () => {
                    setView("auth-gateways");
                  });
                }),
                createElement("button", (button) => {
                  button.type = "button";
                  button.className = "secondary";
                  button.textContent = "MFE Management";
                  button.addEventListener("click", () => {
                    setView("mfe-management");
                  });
                }),
              );
            });
            card.append(actions);
          }),
        );
      }),
      createElement("p", (p) => {
        p.className = "section-muted";
        p.textContent = `Cloudflare app migration target: ${internalAccounts.length + externalAccounts.length} accounts + ${state.mfeCatalog.length} MFE entries.`;
      }),
    );

    const listPanel = createElement("section", (listWrap) => {
      listWrap.className = "section-card section-card--compact";
      listWrap.append(
        createElement("h2", (h2) => {
          h2.textContent = "Recent activity";
        }),
        createElement("div", (activity) => {
          activity.className = "activity-list";
          const snapshot = [...state.mfeCatalog, ...state.authGatewayAccounts.internal, ...state.authGatewayAccounts.external]
            .sort((left, right) => {
              const leftDate = "updated_at" in left
                ? left.updated_at
                : "updatedAt" in left
                  ? left.updatedAt
                  : nowStamp();
              const rightDate = "updated_at" in right
                ? right.updated_at
                : "updatedAt" in right
                  ? right.updatedAt
                  : nowStamp();
              return compareDateStringsByPreference(leftDate, rightDate);
            })
            .slice(0, 8)
            .map((entry) => {
              const maybeDate = "updated_at" in entry
                ? entry.updated_at
                : "updatedAt" in entry
                  ? entry.updatedAt
                  : nowStamp();
              return createElement("article", (item) => {
                item.className = "activity-item";
                item.append(
                  createElement("span", (name) => {
                    if ("module_key" in entry) {
                      name.textContent = entry.module_key;
                    } else {
                      name.textContent = entry.username;
                    }
                  }),
                  createElement("time", (time) => {
                    time.textContent = formatStamp(maybeDate);
                  }),
                );
              });
            });
          for (const node of snapshot) {
            activity.append(node);
          }
          if (snapshot.length === 0) {
            activity.append(
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = "No recent activity yet.";
              }),
            );
          }
        }),
      );
    });

    section.append(listPanel);
  });
}


function createRuntimeStatusPage(): HTMLElement {
  const summary = runtimeStatusSummary;
  const items = summary?.items ?? [];
  const selectedRunId = runtimeStatusSelectedRunDetail?.run?.id ?? null;

  return createElement("section", (section) => {
    section.className = "section-card runtime-status-page";
    section.append(
      createElement("div", (hero) => {
        hero.className = "runtime-status__hero";
        hero.append(
          createElement("div", (copy) => {
            copy.className = "runtime-status__hero-copy";
            copy.append(
              createElement("span", (eyebrow) => {
                eyebrow.className = "runtime-status__eyebrow";
                eyebrow.textContent = "Runtime checks";
              }),
              createElement("h2", (h2) => {
                h2.textContent = "Canary status";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = summary
                  ? `Updated ${formatStamp(summary.generated_at)}`
                  : runtimeStatusLoading
                    ? "Loading latest canary status..."
                    : "No runtime status loaded yet.";
              }),
            );
          }),
          createElement("div", (actions) => {
            actions.className = "runtime-status__hero-actions";
            actions.append(
              createElement("span", (chip) => {
                chip.className = `chip chip--${runtimeSummaryTone(summary)}`;
                chip.textContent = runtimeSummaryLabel(summary);
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary runtime-status__refresh";
                button.textContent = runtimeStatusLoading ? "Refreshing..." : "Refresh";
                button.disabled = runtimeStatusLoading;
                button.addEventListener("click", () => {
                  void loadRuntimeStatusSummary(true);
                });
              }),
            );
          }),
        );
      }),
      createElement("div", (strip) => {
        strip.className = "runtime-status__summary-strip";
        strip.append(
          createRuntimeStatusKpi("Definitions", `${summary?.counts.definitions ?? 0}`, `${summary?.counts.enabled ?? 0} enabled`),
          createRuntimeStatusKpi("Healthy", `${summary?.counts.healthy ?? 0}`, "passing", "success"),
          createRuntimeStatusKpi("Warning", `${summary?.counts.warning ?? 0}`, "attention", "warning"),
          createRuntimeStatusKpi("Critical", `${summary?.counts.critical ?? 0}`, "failed", "error"),
        );
      }),
    );

    if (runtimeStatusError) {
      section.append(createRuntimeStatusNotice(`Unable to load runtime status: ${runtimeStatusError}`, "error"));
    }

    section.append(
      createElement("div", (body) => {
        body.className = "runtime-status__body";
        body.append(
          createElement("section", (listPanel) => {
            listPanel.className = "runtime-status__panel";
            listPanel.append(
              createElement("div", (head) => {
                head.className = "runtime-status__panel-head";
                head.append(
                  createElement("div", (copy) => {
                    copy.append(
                      createElement("h3", (h3) => {
                        h3.className = "runtime-status__subsection-title";
                        h3.textContent = "Checks";
                      }),
                      createElement("p", (p) => {
                        p.className = "section-muted";
                        p.textContent = items.length > 0
                          ? `${items.length} configured check${items.length === 1 ? "" : "s"}`
                          : runtimeStatusLoading
                            ? "Loading configured checks..."
                            : "No checks are configured.";
                      }),
                    );
                  }),
                );
              }),
              createElement("div", (list) => {
                list.className = "runtime-status__check-list";
                if (items.length === 0) {
                  list.append(
                    createRuntimeStatusNotice(
                      runtimeStatusLoading ? "Loading canary checks..." : "No runtime checks were returned.",
                    ),
                  );
                  return;
                }

                for (const item of items) {
                  const run = item.latest_run;
                  const definition = item.definition;
                  const isSelected = Boolean(run?.id && run.id === selectedRunId);
                  list.append(
                    createElement("article", (card) => {
                      card.className = `runtime-status__check-card${isSelected ? " runtime-status__check-card--active" : ""}`;
                      card.append(
                        createElement("div", (top) => {
                          top.className = "runtime-status__check-top";
                          top.append(
                            createElement("div", (copy) => {
                              copy.className = "runtime-status__check-copy";
                              copy.append(
                                createElement("strong", (name) => {
                                  name.textContent = definition.name || definition.key;
                                }),
                                createElement("span", (meta) => {
                                  meta.textContent = definition.domain || definition.key;
                                }),
                              );
                            }),
                            createRuntimeStatusChip(run),
                          );
                        }),
                        createElement("p", (summaryLine) => {
                          summaryLine.className = "runtime-status__check-summary";
                          summaryLine.textContent = run?.summary
                            || definition.description
                            || "Waiting for first run.";
                        }),
                        createElement("div", (facts) => {
                          facts.className = "runtime-status__facts";
                          facts.append(
                            createRuntimeStatusFact("Started", run?.started_at ? formatStamp(run.started_at) : "Never"),
                            createRuntimeStatusFact("Duration", formatRuntimeDuration(run?.duration_ms)),
                            createRuntimeStatusFact("Trigger", run?.trigger_source || "none"),
                          );
                        }),
                        createElement("div", (actions) => {
                          actions.className = "inline-actions runtime-status__actions";
                          actions.append(
                            createElement("button", (button) => {
                              button.type = "button";
                              button.className = "secondary";
                              button.textContent = runtimeStatusRunDetailLoadingId === run?.id ? "Loading..." : "Details";
                              button.disabled = !run?.id || runtimeStatusRunDetailLoadingId === run?.id;
                              button.addEventListener("click", () => {
                                if (run?.id) {
                                  void loadRuntimeStatusRunDetail(run.id);
                                }
                              });
                            }),
                            createElement("button", (button) => {
                              button.type = "button";
                              button.textContent = runtimeStatusActionInFlightKey === definition.key ? "Running..." : "Run";
                              button.disabled = runtimeStatusLoading
                                || runtimeStatusActionInFlightKey !== null
                                || definition.enabled === false;
                              button.addEventListener("click", () => {
                                void triggerRuntimeStatusCanary(definition.key);
                              });
                            }),
                          );
                        }),
                      );
                    }),
                  );
                }
              }),
            );
          }),
          createRuntimeStatusDetailPanel(),
        );
      }),
    );
  });
}

function createRuntimeStatusDetailPanel(): HTMLElement {
  const detail = runtimeStatusSelectedRunDetail;
  const run = detail?.run ?? null;
  return createElement("section", (panel) => {
    panel.className = "runtime-status__panel runtime-status__detail-panel";
    panel.append(
      createElement("div", (head) => {
        head.className = "runtime-status__panel-head";
        head.append(
          createElement("div", (copy) => {
            copy.append(
              createElement("h3", (h3) => {
                h3.className = "runtime-status__subsection-title";
                h3.textContent = "Run detail";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = run
                  ? `${run.definition_key} · ${formatStamp(run.started_at)}`
                  : "Select a check run to inspect its steps.";
              }),
            );
          }),
        );
      }),
    );

    if (!run) {
      panel.append(createRuntimeStatusNotice("No canary run selected."));
      return;
    }

    panel.append(
      createElement("div", (facts) => {
        facts.className = "runtime-status__facts runtime-status__facts--detail";
        facts.append(
          createRuntimeStatusFact("Status", asString(run.status, "unknown").toUpperCase()),
          createRuntimeStatusFact("Severity", asString(run.severity, "unknown").toUpperCase()),
          createRuntimeStatusFact("Duration", formatRuntimeDuration(run.duration_ms)),
          createRuntimeStatusFact("Request", run.request_id || "-"),
        );
      }),
    );

    if (run.error) {
      panel.append(createRuntimeStatusNotice(run.error, "error"));
    }

    panel.append(
      createElement("div", (steps) => {
        steps.className = "runtime-status__steps";
        const sortedSteps = [...(detail?.steps ?? [])].sort((left, right) => {
          const leftSort = typeof left.sort === "number" ? left.sort : 0;
          const rightSort = typeof right.sort === "number" ? right.sort : 0;
          return leftSort - rightSort || left.name.localeCompare(right.name);
        });
        if (sortedSteps.length === 0) {
          steps.append(createRuntimeStatusNotice("No step results were returned."));
          return;
        }
        for (const step of sortedSteps) {
          steps.append(
            createElement("article", (stepCard) => {
              stepCard.className = "runtime-status__step-card";
              stepCard.append(
                createElement("div", (top) => {
                  top.className = "runtime-status__step-top";
                  top.append(
                    createElement("div", (copy) => {
                      copy.className = "runtime-status__check-copy";
                      copy.append(
                        createElement("strong", (name) => {
                          name.textContent = step.name || step.step_key;
                        }),
                        createElement("span", (meta) => {
                          meta.textContent = `${step.step_key} · ${formatRuntimeDuration(step.duration_ms)}`;
                        }),
                      );
                    }),
                    createRuntimeStatusChip(step),
                  );
                }),
                createElement("p", (summaryLine) => {
                  summaryLine.className = "runtime-status__check-summary";
                  summaryLine.textContent = step.summary || step.error || "No summary returned.";
                }),
              );
            }),
          );
        }
      }),
    );
  });
}

function createRuntimeStatusKpi(
  label: string,
  value: string,
  subtext: string,
  tone: "success" | "warning" | "error" | "neutral" = "neutral",
): HTMLElement {
  return createElement("article", (card) => {
    card.className = `runtime-status__value-card runtime-status__value-card--${tone}`;
    card.append(
      createElement("h4", (h4) => {
        h4.textContent = label;
      }),
      createElement("p", (p) => {
        p.textContent = value;
      }),
      createElement("span", (span) => {
        span.textContent = subtext;
      }),
    );
  });
}

function createRuntimeStatusFact(label: string, value: string): HTMLElement {
  return createElement("div", (fact) => {
    fact.className = "runtime-status__fact";
    fact.append(
      createElement("span", (span) => {
        span.textContent = label;
      }),
      createElement("strong", (strong) => {
        strong.textContent = value;
      }),
    );
  });
}

function createRuntimeStatusChip(source: RuntimeCanaryRun | RuntimeCanaryStep | null): HTMLElement {
  const status = asString(source?.status, "unknown").toLowerCase();
  const severity = asString(source?.severity, "unknown").toLowerCase();
  const tone = runtimeStatusTone(status, severity);
  return createElement("span", (chip) => {
    chip.className = `chip chip--${tone}`;
    chip.textContent = status.toUpperCase();
  });
}

function createRuntimeStatusNotice(message: string, tone: "info" | "error" = "info"): HTMLElement {
  return createElement("div", (notice) => {
    notice.className = `runtime-status__notice${tone === "error" ? " runtime-status__notice--error" : ""}`;
    notice.textContent = message;
  });
}

function runtimeStatusTone(status: string, severity: string): "success" | "warning" | "error" | "pending" | "disabled" {
  if (status === "running") {
    return "pending";
  }
  if (status === "skipped") {
    return "disabled";
  }
  if (status === "failed" || severity === "critical") {
    return "error";
  }
  if (severity === "warning") {
    return "warning";
  }
  if (status === "succeeded" || severity === "healthy") {
    return "success";
  }
  return "disabled";
}

function runtimeSummaryTone(summary: RuntimeCanarySummary | null): "success" | "warning" | "error" | "disabled" {
  if (!summary) {
    return "disabled";
  }
  if (summary.counts.critical > 0) {
    return "error";
  }
  if (summary.counts.warning > 0 || summary.counts.unknown > 0) {
    return "warning";
  }
  return "success";
}

function runtimeSummaryLabel(summary: RuntimeCanarySummary | null): string {
  if (!summary) {
    return runtimeStatusLoading ? "LOADING" : "NOT LOADED";
  }
  if (summary.counts.critical > 0) {
    return "CRITICAL";
  }
  if (summary.counts.warning > 0) {
    return "WARNING";
  }
  if (summary.counts.unknown > 0) {
    return "UNKNOWN";
  }
  return "HEALTHY";
}

function formatRuntimeDuration(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "-";
  }
  if (value < 1000) {
    return `${Math.round(value)}ms`;
  }
  return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0)}s`;
}

function createSystemStatusPage(): HTMLElement {
  const systems = getSystemStatusSystems();
  const selectedSystem = getActiveSystemStatusProfile();
  const selectedSnapshot = getActiveSystemStatusSnapshot();
  const selectedServices = getSystemStatusServices();
  const selectedService = selectedServices.find((entry) => entry.id === systemStatusSelectedServiceId) ?? selectedServices[0];
  const selectedSystemSections = getVmSystemProfileSections(selectedSystem);
  const selectedEndpointSummary = getVmSystemEndpointSummary(selectedSystem);
  const loadedSections = getVmStatsLoadedSections(selectedSnapshot);
  const isLoading = systemStatusLoading || systemStatusSystemsLoading;
  const inDetailMode = systemStatusDetailsOpen && Boolean(selectedSystem);
  if (systemStatusSystemsLoaded) {
    ensureSystemStatusSummaryRefresh();
  }
  const isCritical = selectedSnapshot?.status === "critical";
  const isWarning = selectedSnapshot?.status === "warning";
  const storageUsedPercent = getDisplayStorageUsedPercent(selectedSnapshot);
  const cpuPercent = getDisplayPercent(selectedSnapshot?.cpuPercent);
  const memoryPercent = getDisplayPercent(selectedSnapshot?.memoryPercent);
  const swapPercent = getDisplayPercent(selectedSnapshot?.swapPercent);
  const inodePercent = getDisplayPercent(selectedSnapshot?.storageInodePercent);
  const selectedReturnedSections = selectedSystemSections.length > 0
    ? countVmStatsReturnedProfileSections(selectedSnapshot, selectedSystemSections)
    : loadedSections.length;
  const selectedTotalSections = selectedSystemSections.length || loadedSections.length;
  const selectedHealthTone = isCritical ? "error" : isWarning ? "warning" : selectedSnapshot ? "success" : "neutral";
  const selectedHealthLabel = selectedSnapshot
    ? selectedSnapshot.status.toUpperCase()
    : isLoading
      ? "LOADING"
      : "WAITING";

  if (!inDetailMode) {
    return createElement("section", (section) => {
      section.className = "section-card system-status-page system-status-page--list";
      section.dataset.systemStatusMode = "list";
      section.append(
        createElement("div", (hero) => {
          hero.className = "system-status__hero";
          hero.dataset.systemStatusRegion = "hero";
          hero.append(
            createElement("div", (copy) => {
              copy.className = "system-status__hero-copy";
              copy.append(
                createElement("span", (eyebrow) => {
                  eyebrow.className = "system-status__eyebrow";
                  eyebrow.textContent = "Live systems";
                }),
                createElement("h2", (h2) => {
                  h2.textContent = "Monitored systems";
                }),
                createElement("p", (p) => {
                  p.className = "section-muted";
                  p.textContent = "Choose a system to open its full operational detail page.";
                }),
              );
            }),
            createElement("div", (status) => {
              status.className = "system-status__hero-status";
              status.append(
                createElement("span", (chip) => {
                  chip.className = "chip chip--success";
                  chip.textContent = `${systems.length} SYSTEM${systems.length === 1 ? "" : "S"}`;
                }),
                createElement("button", (button) => {
                  button.type = "button";
                  button.className = "secondary system-status__refresh";
                  button.textContent = systemStatusSummaryLoading ? "Refreshing..." : "Refresh summaries";
                  button.disabled = systemStatusSummaryLoading || systemStatusSystemsLoading;
                  button.addEventListener("click", () => {
                    void loadSystemStatusSummaries();
                  });
                }),
              );
            }),
          );
        }),
        createElement("section", (listPanel) => {
          listPanel.className = "system-status__panel system-status__panel--list";
          listPanel.dataset.systemStatusRegion = "systems";
          listPanel.append(
            createElement("div", (panelHead) => {
              panelHead.className = "system-status__panel-head";
              panelHead.append(
                createElement("div", (copy) => {
                  copy.append(
                    createElement("h3", (title) => {
                      title.className = "system-status__subsection-title";
                      title.textContent = "Systems";
                    }),
                    createElement("p", (p) => {
                      p.className = "section-muted";
                      p.textContent = systems.length > 0
                        ? "Tap a card to open the details page."
                        : systemStatusSystemsLoading
                          ? "Loading monitored systems..."
                          : "No monitored systems discovered yet.";
                    }),
                  );
                }),
              );
            }),
            createMetricLegend(),
            createElement("div", (cards) => {
              cards.className = "system-status__system-cards";

              if (systems.length === 0) {
                cards.append(
                  createInlineNotice(
                    systemStatusSystemsLoading
                      ? "Loading monitored systems..."
                      : "No monitored systems discovered yet.",
                  ),
                );
                return;
              }

              for (const system of systems) {
                const snapshot = systemStatusBySystem[system.id] ?? null;
                const endpointSummary = getVmSystemEndpointSummary(system);
                const cardCpuPercent = getDisplayPercent(snapshot?.cpuPercent);
                const cardMemoryPercent = getDisplayPercent(snapshot?.memoryPercent);
                const cardStoragePercent = getDisplayStorageUsedPercent(snapshot);
                const statusText = snapshot
                  ? snapshot.status.toUpperCase()
                  : systemStatusLoading && system.id === systemStatusSelectedId
                    ? "LOADING"
                    : "NOT LOADED";
                const statusTone = snapshot?.status === "critical"
                  ? "error"
                  : snapshot?.status === "warning"
                    ? "pending"
                    : snapshot
                      ? "success"
                      : "disabled";

                cards.append(
                  createElement("button", (card) => {
                    card.type = "button";
                    card.className = "system-status__system-card";
                    card.addEventListener("click", () => {
                      setActiveSystemStatusId(system.id);
                    });
                    card.append(
                      createElement("div", (top) => {
                        top.className = "system-status__system-top";
                        top.append(
                          createElement("span", (name) => {
                            name.className = "system-status__system-name";
                            name.textContent = system.name;
                          }),
                          createElement("span", (chip) => {
                            chip.className = `chip chip--${statusTone}`;
                            chip.textContent = statusText;
                          }),
                        );
                      }),
                      createElement("p", (meta) => {
                        meta.className = "system-status__system-meta";
                        meta.textContent = endpointSummary || `${system.provider} · ${system.hostname}`;
                      }),
                      createElement("div", (quickStats) => {
                        quickStats.className = "system-status__mini-stats";
                        quickStats.append(
                          createMiniStat("CPU", formatVmStatsLoadedValue(snapshot, ["quick"], formatPercentValue(cardCpuPercent)), metricTone(cardCpuPercent)),
                          createMiniStat("Mem", formatVmStatsLoadedValue(snapshot, ["quick"], formatPercentValue(cardMemoryPercent)), metricTone(cardMemoryPercent)),
                          createMiniStat("Disk", formatVmStatsLoadedValue(snapshot, ["storage"], formatPercentValue(cardStoragePercent)), metricTone(cardStoragePercent)),
                          createMiniStat("Load", formatVmStatsLoadedValue(snapshot, ["quick"], `${snapshot?.loadAverage ?? 0}`)),
                        );
                      }),
                      createElement("span", (meta) => {
                        meta.className = "system-status__system-foot";
                        meta.textContent = snapshot
                          ? `Updated ${formatStamp(snapshot.collectedAt)}`
                          : systemStatusSummaryLoading
                            ? "Loading summary"
                            : "Open details";
                      }),
                    );
                  }),
                );
              }
            }),
          );
        }),
      );
    });
  }

  return createElement("section", (section) => {
    section.className = "section-card system-status-page system-status-page--detail";
    section.dataset.systemStatusMode = "detail";
    section.dataset.systemStatusSystemId = selectedSystem?.id ?? "";
    section.append(
      createElement("div", (hero) => {
        hero.className = "system-status__hero";
        hero.dataset.systemStatusRegion = "hero";
        hero.append(
          createElement("button", (button) => {
            button.type = "button";
            button.className = "secondary system-status__back";
            button.textContent = "< Systems";
            button.setAttribute("aria-label", "Back to monitored systems");
            button.addEventListener("click", () => {
              closeSystemStatusDetails();
            });
          }),
          createElement("div", (copy) => {
            copy.className = "system-status__hero-copy";
            copy.append(
              createElement("span", (eyebrow) => {
                eyebrow.className = "system-status__eyebrow";
                eyebrow.textContent = "Selected system";
              }),
              createElement("h2", (h2) => {
                h2.textContent = selectedSystem ? selectedSystem.name : "System details";
              }),
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = selectedEndpointSummary
                  || selectedSystem?.hostname
                  || "Monitor VM health, sessions, services, ports, and logs from GraphQL telemetry.";
              }),
            );
          }),
          createElement("div", (status) => {
            status.className = "system-status__hero-status";
            status.append(
              createElement("span", (chip) => {
                chip.className = `chip chip--${selectedHealthTone === "warning" ? "pending" : selectedHealthTone === "neutral" ? "disabled" : selectedHealthTone}`;
                chip.textContent = selectedHealthLabel;
              }),
              createElement("span", (meta) => {
                meta.className = "section-muted";
                meta.textContent = selectedSnapshot
                  ? `Updated ${formatStamp(selectedSnapshot.collectedAt)}`
                  : isLoading
                    ? "Loading telemetry"
                    : "No snapshot loaded";
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary system-status__refresh";
                button.textContent = isLoading ? "Refreshing..." : "Refresh";
                button.disabled = isLoading || !selectedSystem;
                button.addEventListener("click", () => {
                  void loadSystemStatusSnapshot(selectedSystem?.id ?? null);
                });
              }),
            );
            if (selectedSnapshot) {
              status.append(createHardwareDialogButton("system-status__hardware-action--mobile-hero"));
            }
          }),
        );
      }),
      createElement("div", (summary) => {
        summary.className = "system-status__summary-strip";
        summary.dataset.systemStatusRegion = "summary";
        summary.append(
          createSystemStatusKpi(
            "CPU",
            formatVmStatsLoadedValue(selectedSnapshot, ["quick"], formatPercentValue(cpuPercent)),
            "processor",
            metricTone(cpuPercent),
          ),
          createSystemStatusKpi(
            "Memory",
            formatVmStatsLoadedValue(selectedSnapshot, ["quick"], formatPercentValue(memoryPercent)),
            "ram used",
            metricTone(memoryPercent),
          ),
          createSystemStatusKpi(
            "Storage",
            formatVmStatsLoadedValue(selectedSnapshot, ["storage"], formatPercentValue(storageUsedPercent)),
            "disk used",
            metricTone(storageUsedPercent),
          ),
          createSystemStatusKpi(
            "DB",
            formatVmStatsLoadedValue(selectedSnapshot, ["sessions", "sessions:db"], `${selectedSnapshot?.dbSessions ?? 0}`),
            "sessions",
          ),
          createSystemStatusKpi(
            "SSH",
            formatVmStatsLoadedValue(selectedSnapshot, ["sessions", "sessions:ssh"], `${selectedSnapshot?.sshSessions ?? 0}`),
            "sessions",
          ),
          createSystemStatusKpi(
            "Procs",
            formatVmStatsLoadedValue(selectedSnapshot, ["processes"], `${selectedSnapshot?.processCount ?? 0}`),
            "running",
          ),
        );
      }),
      createElement("article", (detailCard) => {
        detailCard.className = "system-status__detail-card system-status__detail-card--open";
        detailCard.dataset.systemStatusRegion = "detail";

        if (systemStatusSystemsLoading) {
          detailCard.append(createInlineNotice("Loading monitor catalog..."));
          return;
        }

        if (!selectedSystem) {
          detailCard.append(createInlineNotice("No system selected."));
          return;
        }

        detailCard.append(
          createElement("div", (headerRow) => {
            headerRow.className = "system-status__detail-head";
            headerRow.append(
              createElement("div", (copy) => {
                copy.append(
                  createElement("span", (eyebrow) => {
                    eyebrow.className = "system-status__eyebrow";
                    eyebrow.textContent = "Drilldown";
                  }),
                  createElement("h3", (h3) => {
                    h3.textContent = selectedSystem.name;
                  }),
                );
              }),
            );
          }),
          createElement("p", (meta) => {
            meta.className = "section-muted";
            meta.textContent = selectedEndpointSummary || `${selectedSystem.provider} · ${selectedSystem.hostname} · ${selectedSystem.environment}`;
          }),
        );

        if (systemStatusError) {
          detailCard.append(createInlineNotice(`Unable to load status: ${systemStatusError}`, "error"));
        }

        if (!selectedSnapshot && !isLoading) {
          detailCard.append(createInlineNotice("No snapshot loaded yet. Tap Refresh to pull the latest stats."));
          return;
        }

        if (selectedSnapshot && isLoading) {
          detailCard.append(
            createInlineNotice(
              loadedSections.length > 0
                ? `Showing returned sections: ${loadedSections.join(", ")}.`
                : "Waiting for the first telemetry section to return.",
            ),
          );
        }

        if (selectedSnapshot) {
          detailCard.append(
            createElement("div", (facts) => {
              facts.className = "system-status__facts";
              facts.append(
                createFact("Status", selectedSnapshot.status.toUpperCase()),
                createFact("Updated", formatStamp(selectedSnapshot.collectedAt)),
                createFact(
                  "Sections",
                  selectedTotalSections > 0
                    ? `${selectedReturnedSections}/${selectedTotalSections}`
                    : loadedSections.length > 0
                      ? String(loadedSections.length)
                      : "Pending",
                ),
                createFact("Uptime", formatVmStatsLoadedValue(selectedSnapshot, ["quick"], `${Math.round(selectedSnapshot.uptimeHours)}h`)),
                createFact("Root disk", formatVmStatsLoadedValue(selectedSnapshot, ["storage"], formatPercentValue(storageUsedPercent))),
                createFact("DB sessions", formatVmStatsLoadedValue(selectedSnapshot, ["sessions", "sessions:db"], `${selectedSnapshot.dbSessions}`)),
              );
            }),
            createElement("div", (detailMetrics) => {
              detailMetrics.className = "system-status__detail-metrics";
              detailMetrics.append(
                createSystemStatusKpi("Load", formatVmStatsLoadedValue(selectedSnapshot, ["quick"], String(selectedSnapshot.loadAverage)), "1 min"),
                createSystemStatusKpi("Swap", formatVmStatsLoadedValue(selectedSnapshot, ["quick"], formatSwapValue(selectedSnapshot, swapPercent)), "used", metricTone(swapPercent)),
                createSystemStatusKpi("Inodes", formatVmStatsLoadedValue(selectedSnapshot, ["storage"], formatPercentValue(inodePercent)), "used", metricTone(inodePercent)),
                createSystemStatusKpi("Net in", formatVmStatsLoadedValue(selectedSnapshot, ["quick"], `${selectedSnapshot.networkInMbps}`), "Mbps"),
                createSystemStatusKpi("Net out", formatVmStatsLoadedValue(selectedSnapshot, ["quick"], `${selectedSnapshot.networkOutMbps}`), "Mbps"),
                createSystemStatusKpi("Services", formatVmStatsLoadedValue(selectedSnapshot, ["services"], `${selectedSnapshot.services.length}`), "reported"),
              );
            }),
            createHardwareSummaryPanel(),
            createDetailTabSelector(),
            createActiveDetailSection(),
          );
        }
      }),
    );

    const logDialog = createLogDialog();
    if (logDialog) {
      logDialog.dataset.systemStatusRegion = "service-log-dialog";
      section.append(logDialog);
    }
    const logFileDialog = createLogFileDialog();
    if (logFileDialog) {
      logFileDialog.dataset.systemStatusRegion = "log-file-dialog";
      section.append(logFileDialog);
    }
    const hardwareDialog = createHardwareDialog();
    if (hardwareDialog) {
      hardwareDialog.dataset.systemStatusRegion = "hardware-dialog";
      section.append(hardwareDialog);
    }
  });

  function metricTone(value: number | undefined): "error" | "warning" | "success" | "neutral" {
    if (value === undefined || !Number.isFinite(value)) {
      return "neutral";
    }
    if (value >= VM_STATS_HEALTH_CRITICAL_PERCENT) {
      return "error";
    }
    if (value >= VM_STATS_HEALTH_WARNING_PERCENT) {
      return "warning";
    }
    return "success";
  }

  function getDisplayPercent(value: number | null | undefined): number | undefined {
    return typeof value === "number" && Number.isFinite(value) ? clampNumber(value, 0, 100) : undefined;
  }

  function getDisplayStorageUsedPercent(snapshot: VmSystemStats | null): number | undefined {
    if (!snapshot) {
      return undefined;
    }
    const rootMount = snapshot.storageMounts.find((mount) => mount.mountpoint === "/");
    const mountCandidate = rootMount ?? snapshot.storageMounts[0];
    const calculated = snapshot.storageTotalGb > 0
      ? clampNumber((snapshot.storageUsedGb / snapshot.storageTotalGb) * 100, 0, 100)
      : undefined;
    const candidates = [
      mountCandidate?.usedPercent,
      snapshot.storageUsedPercent,
      snapshot.diskPercent,
      calculated,
    ].filter((value): value is number => typeof value === "number" && Number.isFinite(value));
    return candidates.find((value) => value > 0) ?? candidates[0];
  }

  function findProcessForService(service: VmSystemService): VmProcessInfo | null {
    const processes = selectedSnapshot?.processes ?? [];
    if (service.pid > 0) {
      const byPid = processes.find((process) => process.pid === service.pid);
      if (byPid) {
        return byPid;
      }
    }
    const tokens = [service.name, service.id]
      .map((value) => value.toLowerCase())
      .filter((value) => value.length > 2);
    return processes.find((process) => {
      const command = process.command.toLowerCase();
      return tokens.some((token) => command.includes(token));
    }) ?? null;
  }

  function getServiceLogAliases(service: VmSystemService): string[] {
    return dedupePreserveOrder([
      service.id,
      service.name,
      service.id && service.id.endsWith(".service") ? "" : `${service.id}.service`,
      service.name && service.name.endsWith(".service") ? "" : `${service.name}.service`,
      inferVmStatsLogUnitFallback(service),
    ].filter((entry): entry is string => Boolean(entry)));
  }

  function hasServiceLogResult(service: VmSystemService): boolean {
    const logs = selectedSnapshot?.serviceLogs ?? {};
    return getServiceLogAliases(service).some((alias) => Object.prototype.hasOwnProperty.call(logs, alias));
  }

  function getServiceLogEntries(service: VmSystemService): VmServiceLogLine[] {
    const logs = selectedSnapshot?.serviceLogs ?? {};
    for (const alias of getServiceLogAliases(service)) {
      const entries = logs[alias];
      if (entries) {
        return entries;
      }
    }
    return [];
  }

  function isServiceLogLoading(service: VmSystemService): boolean {
    return Boolean(
      systemStatusLogsLoadingServiceId
        && getServiceLogAliases(service).includes(systemStatusLogsLoadingServiceId),
    );
  }

  function formatPercentValue(value: number | undefined): string {
    if (value === undefined || !Number.isFinite(value)) {
      return "Pending";
    }
    const rounded = Math.abs(value) < 10 ? Math.round(value * 10) / 10 : Math.round(value);
    return `${rounded}%`;
  }

  function formatSwapValue(snapshot: VmSystemStats | null, value: number | undefined): string {
    if (snapshot?.swapTotalGb === 0) {
      return "No swap";
    }
    return formatPercentValue(value);
  }

  function formatProcessPercent(value: number): string {
    const rounded = Math.abs(value) < 10 ? Math.round(value * 10) / 10 : Math.round(value);
    return `${rounded}%`;
  }

  function formatBytes(value: number): string {
    if (!Number.isFinite(value) || value <= 0) {
      return "0 B";
    }
    const units = ["B", "KB", "MB", "GB", "TB"];
    let size = value;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex += 1;
    }
    const rounded = size < 10 && unitIndex > 0 ? Math.round(size * 10) / 10 : Math.round(size);
    return `${rounded} ${units[unitIndex]}`;
  }

  function createFilterToggle(
    label: string,
    options: Array<{ label: string; active: boolean; onSelect: () => void }>,
  ): HTMLElement {
    return createElement("div", (toggle) => {
      toggle.className = "system-status__filter-toggle";
      toggle.append(
        createElement("span", (toggleLabel) => {
          toggleLabel.className = "system-status__filter-label";
          toggleLabel.textContent = label;
        }),
      );
      for (const option of options) {
        toggle.append(
          createElement("button", (button) => {
            button.type = "button";
            button.className = `system-status__filter-option${option.active ? " system-status__filter-option--active" : ""}`;
            button.setAttribute("aria-pressed", String(option.active));
            button.textContent = option.label;
            button.addEventListener("click", option.onSelect);
          }),
        );
      }
    });
  }

  function createServicesStateControl(): HTMLElement {
    return createFilterToggle("State", [
      {
        label: "Running",
        active: systemStatusServiceStateFilter === "running",
        onSelect: () => setSystemStatusServiceStateFilter("running"),
      },
      {
        label: "All",
        active: systemStatusServiceStateFilter === "all",
        onSelect: () => setSystemStatusServiceStateFilter("all"),
      },
    ]);
  }

  function createLogRangeControl(): HTMLElement {
    return createFilterToggle("Range", [
      {
        label: "Today",
        active: systemStatusLogRange === "today",
        onSelect: () => setSystemStatusLogRange("today"),
      },
      {
        label: "All",
        active: systemStatusLogRange === "all",
        onSelect: () => setSystemStatusLogRange("all"),
      },
    ]);
  }

  function createHardwareDialogButton(extraClassName = "", label = "All hardware"): HTMLButtonElement {
    return createElement("button", (button) => {
      button.type = "button";
      button.className = `secondary system-status__hardware-action${extraClassName ? ` ${extraClassName}` : ""}`;
      button.textContent = systemStatusHardwareLoading ? "Loading..." : label;
      button.disabled = systemStatusHardwareLoading && !selectedSnapshot?.hardware;
      button.addEventListener("click", () => {
        openSystemStatusHardwareDialog();
      });
    });
  }

  function createHardwareSummaryPanel(): HTMLElement {
    return createElement("section", (panel) => {
      panel.className = "system-status__hardware-panel";
      const summary = summarizeVmHardware(selectedSnapshot?.hardware);
      panel.append(
        createElement("div", (head) => {
          head.className = "system-status__subsection-head";
          head.append(
            createElement("div", (copy) => {
              copy.append(
                createElement("h4", (title) => {
                  title.className = "system-status__subsection-title";
                  title.textContent = "Hardware";
                }),
                createElement("p", (meta) => {
                  meta.className = "section-muted";
                  meta.textContent = summary
                    ? summary.rawDetail
                    : systemStatusHardwareLoading
                      ? "Loading hardware inventory..."
                      : "Hardware inventory has not been returned yet.";
                }),
              );
            }),
            createHardwareDialogButton(),
          );
        }),
      );

      if (!summary) {
        panel.append(
          systemStatusHardwareError
            ? createInlineNotice(`Unable to load hardware inventory: ${systemStatusHardwareError}`, "error")
            : createInlineNotice(
              hasVmStatsLoadedSection(selectedSnapshot, "hardware")
                ? "No hardware fields were returned."
                : "Hardware data is still loading.",
            ),
        );
        return;
      }

      panel.append(
        createElement("div", (facts) => {
          facts.className = "system-status__hardware-summary";
          facts.append(
            createFact("CPU", summary.cpuModel),
            createFact("Topology", summary.cpuTopology),
            createFact("Platform", summary.platform),
            createFact("Kernel", summary.kernel),
            createFact("Network", summary.networkInterfaces),
            createFact("PCI", summary.pciDevices),
          );
        }),
      );
    });
  }

  function parsePercentText(value: string): number | null {
    const match = value.match(/(-?\d+(?:\.\d+)?)%/);
    if (!match) {
      return null;
    }
    const parsed = Number(match[1]);
    return Number.isFinite(parsed) ? clampNumber(parsed, 0, 100) : null;
  }

  function createSystemStatusKpi(
    label: string,
    value: string,
    detail: string,
    tone: "error" | "warning" | "success" | "neutral" = "success",
  ): HTMLElement {
    return createElement("article", (card) => {
      card.className = `system-status__value-card system-status__value-card--${tone}`;
      const percent = parsePercentText(value);
      if (percent !== null) {
        card.classList.add("system-status__value-card--meter");
        card.style.setProperty("--system-status-meter", `${percent}%`);
      }
      card.append(
        createElement("h4", (header) => {
          header.textContent = label;
        }),
        createElement("p", (valueText) => {
          valueText.textContent = value;
        }),
        createElement("p", (small) => {
          small.className = "section-muted";
          small.textContent = detail;
        }),
      );
    });
  }

  function createDetailTabSelector(): HTMLElement {
    const tabs: Array<{ id: SystemStatusDetailTab; label: string }> = [
      { id: "storage", label: "Storage" },
      { id: "hardware", label: "Hardware" },
      { id: "services", label: "Services" },
      { id: "ports", label: "Ports" },
      { id: "logs", label: "Logs" },
      { id: "sections", label: "Data" },
    ];
    return createElement("div", (tabsWrap) => {
      tabsWrap.className = "system-status__tabs";
      tabsWrap.setAttribute("role", "tablist");
      for (const tab of tabs) {
        const active = systemStatusDetailTab === tab.id;
        tabsWrap.append(
          createElement("button", (button) => {
            button.type = "button";
            button.className = `system-status__tab${active ? " system-status__tab--active" : ""}`;
            button.setAttribute("role", "tab");
            button.setAttribute("aria-selected", String(active));
            button.textContent = tab.label;
            button.addEventListener("click", () => {
              setSystemStatusDetailTab(tab.id);
            });
          }),
        );
      }
    });
  }

  function createActiveDetailSection(): HTMLElement {
    if (systemStatusDetailTab === "storage") {
      return createStorageSection();
    }
    if (systemStatusDetailTab === "services") {
      return createServicesSection();
    }
    if (systemStatusDetailTab === "hardware") {
      return createHardwareSection();
    }
    if (systemStatusDetailTab === "ports") {
      return createPortsSection();
    }
    if (systemStatusDetailTab === "logs") {
      return createLogsSection();
    }
    return createReturnedSectionsChips();
  }

  function createStorageSection(): HTMLElement {
    return createElement("section", (storageSection) => {
      storageSection.className = "system-status__subsection";
      const inventory = selectedSnapshot?.storageInventory ?? [];
      storageSection.append(
        createElement("h4", (title) => {
          title.className = "system-status__subsection-title";
          title.textContent = "Measured disk usage";
        }),
        createElement("div", (mountList) => {
          mountList.className = "system-status__storage-list";
          const mounts = selectedSnapshot?.storageMounts ?? [];
          if (mounts.length === 0) {
            mountList.append(
              createInlineNotice(
                selectedSnapshot && hasVmStatsLoadedSection(selectedSnapshot, "storage")
                  ? "No storage mountpoints were returned."
                  : "Storage data is still loading.",
              ),
            );
            return;
          }

          for (const mount of mounts) {
            const usedTone = metricTone(mount.usedPercent);
            mountList.append(
              createElement("article", (mountCard) => {
                mountCard.className = `system-status__storage-card system-status__storage-card--${usedTone}`;
                mountCard.style.setProperty("--system-status-meter", `${clampNumber(mount.usedPercent, 0, 100)}%`);
                mountCard.append(
                  createElement("div", (top) => {
                    top.className = "system-status__storage-top";
                    top.append(
                      createElement("div", (copy) => {
                        copy.append(
                          createElement("strong", (name) => {
                            name.textContent = mount.mountpoint || mount.filesystem;
                          }),
                          createElement("span", (fs) => {
                            fs.className = "section-muted";
                            fs.textContent = mount.filesystem;
                          }),
                        );
                      }),
                      createElement("span", (chip) => {
                        chip.className = `chip chip--${usedTone === "warning" ? "pending" : usedTone === "neutral" ? "disabled" : usedTone}`;
                        chip.textContent = formatPercentValue(mount.usedPercent);
                      }),
                    );
                  }),
                  createElement("div", (bar) => {
                    bar.className = "system-status__bar";
                  }),
                  createElement("div", (facts) => {
                    facts.className = "system-status__storage-facts";
                    facts.append(
                      createFact("Used", `${mount.usedGb.toFixed(1)} GB`),
                      createFact("Size", `${mount.sizeGb.toFixed(1)} GB`),
                      createFact("Free", `${mount.availableGb.toFixed(1)} GB`),
                      createFact("Inodes", formatPercentValue(mount.inodePercent)),
                    );
                  }),
                );
              }),
            );
          }
        }),
      );

      if (inventory.length > 0) {
        storageSection.append(
          createElement("h4", (title) => {
            title.className = "system-status__subsection-title";
            title.textContent = `Mount inventory (${inventory.length})`;
          }),
          createElement("div", (inventoryList) => {
            inventoryList.className = "system-status__mount-inventory";
            for (const mount of inventory) {
              inventoryList.append(
                createElement("article", (row) => {
                  row.className = "system-status__mount-row";
                  row.append(
                    createElement("div", (copy) => {
                      copy.append(
                        createElement("strong", (name) => {
                          name.textContent = mount.mountpoint;
                        }),
                        createElement("span", (meta) => {
                          meta.className = "section-muted";
                          meta.textContent = [mount.source, mount.fstype].filter(Boolean).join(" · ") || "mount";
                        }),
                      );
                    }),
                    createElement("span", (usage) => {
                      usage.className = "section-muted";
                      usage.textContent = typeof mount.usedPercent === "number"
                        ? `${formatPercentValue(mount.usedPercent)} used`
                        : mount.options || "mounted";
                    }),
                  );
                }),
              );
            }
          }),
        );
      } else if (selectedSnapshot && hasVmStatsLoadedSection(selectedSnapshot, "storage")) {
        storageSection.append(createInlineNotice("Full mount inventory is not returned by the deployed backend yet."));
      }
    });
  }

  function createMiniStat(label: string, value: string, tone: "error" | "warning" | "success" | "neutral" = "neutral"): HTMLElement {
    return createElement("span", (item) => {
      item.className = `system-status__mini-stat system-status__mini-stat--${tone}`;
      item.append(
        createElement("span", (itemLabel) => {
          itemLabel.textContent = label;
        }),
        createElement("strong", (itemValue) => {
          itemValue.textContent = value;
        }),
      );
    });
  }

  function createMetricLegend(): HTMLElement {
    return createElement("div", (legend) => {
      legend.className = "system-status__legend";
      legend.setAttribute("aria-label", "Metric threshold legend");
      legend.append(
        createLegendItem("Good", `< ${VM_STATS_HEALTH_WARNING_PERCENT}%`, "success"),
        createLegendItem("Caution", `${VM_STATS_HEALTH_WARNING_PERCENT}-${VM_STATS_HEALTH_CRITICAL_PERCENT - 1}%`, "warning"),
        createLegendItem("Critical", `>= ${VM_STATS_HEALTH_CRITICAL_PERCENT}%`, "error"),
      );
    });
  }

  function createLegendItem(label: string, value: string, tone: "success" | "warning" | "error"): HTMLElement {
    return createElement("span", (item) => {
      item.className = `system-status__legend-item system-status__legend-item--${tone}`;
      item.append(
        createElement("span", (dot) => {
          dot.className = "system-status__legend-dot";
        }),
        createElement("span", (text) => {
          text.textContent = `${label} ${value}`;
        }),
      );
    });
  }

  function createFact(label: string, value: string): HTMLElement {
    return createElement("span", (item) => {
      item.className = "system-status__fact";
      item.append(
        createElement("span", (itemLabel) => {
          itemLabel.textContent = label;
        }),
        createElement("strong", (itemValue) => {
          itemValue.textContent = value;
        }),
      );
    });
  }

  function createInlineNotice(message: string, tone: "info" | "error" = "info"): HTMLElement {
    return createElement("p", (notice) => {
      notice.className = `system-status__notice system-status__notice--${tone}`;
      notice.textContent = message;
    });
  }

  function createReturnedSectionsChips(): HTMLElement {
    const availableSections = selectedSystemSections.length > 0
      ? selectedSystemSections.map((section) => section.id)
      : loadedSections;
    return createElement("section", (section) => {
      section.className = "system-status__subsection";
      section.append(
        createElement("h4", (title) => {
          title.className = "system-status__subsection-title";
          title.textContent = "Returned data";
        }),
        createElement("div", (chips) => {
          chips.className = "system-status__section-chips";
          if (availableSections.length === 0) {
            chips.append(createInlineNotice("Waiting for telemetry sections."));
            return;
          }
          for (const sectionId of availableSections) {
            const returned = selectedSystemSections.length > 0
              ? hasVmStatsProfileSectionReturned(selectedSnapshot, sectionId)
              : loadedSections.includes(sectionId);
            chips.append(
              createElement("span", (chip) => {
                chip.className = `chip chip--${returned ? "success" : "disabled"}`;
                chip.textContent = returned ? sectionId : `${sectionId}: pending`;
              }),
            );
          }
        }),
      );
    });
  }

  function createHardwareSection(): HTMLElement {
    return createElement("section", (hardwareSection) => {
      hardwareSection.className = "system-status__subsection";
      const summary = summarizeVmHardware(selectedSnapshot?.hardware);
      hardwareSection.append(
        createElement("div", (head) => {
          head.className = "system-status__subsection-head";
          head.append(
            createElement("h4", (title) => {
              title.className = "system-status__subsection-title";
              title.textContent = "Hardware inventory";
            }),
            createHardwareDialogButton(),
          );
        }),
      );

      if (!summary) {
        hardwareSection.append(
          systemStatusHardwareError
            ? createInlineNotice(`Unable to load hardware inventory: ${systemStatusHardwareError}`, "error")
            : createInlineNotice(
              selectedSnapshot && hasVmStatsLoadedSection(selectedSnapshot, "hardware")
                ? "No hardware inventory was returned."
                : "Hardware inventory is still loading.",
            ),
        );
        return;
      }

      hardwareSection.append(
        createElement("div", (facts) => {
          facts.className = "system-status__hardware-summary";
          facts.append(
            createFact("CPU", summary.cpuModel),
            createFact("Topology", summary.cpuTopology),
            createFact("Platform", summary.platform),
            createFact("Virtualization", summary.virtualization),
            createFact("Kernel", summary.kernel),
            createFact("Network", summary.networkInterfaces),
            createFact("Block", summary.blockDevices),
            createFact("PCI", summary.pciDevices),
            createFact("USB", summary.usb),
            createFact("CPU flags", summary.flags),
          );
        }),
      );

      if (systemStatusHardwareError) {
        hardwareSection.append(createInlineNotice(`Unable to load full hardware inventory: ${systemStatusHardwareError}`, "error"));
      }
    });
  }

  function createServicesSection(): HTMLElement {
    return createElement("section", (serviceSection) => {
      serviceSection.className = "system-status__subsection";
      serviceSection.append(
        createElement("div", (head) => {
          head.className = "system-status__subsection-head";
          head.append(
            createElement("div", (copy) => {
              copy.append(
                createElement("h4", (title) => {
                  title.className = "system-status__subsection-title";
                  title.textContent = "Services";
                }),
                createElement("p", (meta) => {
                  meta.className = "section-muted";
                  meta.textContent = systemStatusServiceStateFilter === "all"
                    ? "Showing all service units returned by systemd."
                    : "Showing running service units.";
                }),
              );
            }),
            createServicesStateControl(),
          );
        }),
        createElement("div", (serviceList) => {
          serviceList.className = "system-status__services-list";
          const processes = (selectedSnapshot?.processes ?? [])
            .filter((process) => process.command)
            .sort((lhs, rhs) => rhs.cpuPercent - lhs.cpuPercent)
            .slice(0, 8);

          if (!selectedSnapshot) {
            serviceList.append(
              createInlineNotice("Service data is still loading."),
            );
            return;
          }

          if (selectedServices.length === 0) {
            serviceList.append(
              createInlineNotice(
                hasVmStatsLoadedSection(selectedSnapshot, "services")
                  ? "No service data available."
                  : "Service data is still loading.",
              ),
            );
          } else {
            for (const service of selectedServices) {
              const isActive = selectedService?.id === service.id;
              const serviceProcess = findProcessForService(service);
              serviceList.append(
                createElement("article", (serviceItem) => {
                  serviceItem.className = `system-status__service-item${isActive ? " system-status__service-item--active" : ""}`;
                  serviceItem.append(
                    createElement("div", (serviceHead) => {
                      serviceHead.className = "system-status__service-item-head";
                      serviceHead.append(
                        createElement("h5", (h5) => {
                          h5.className = "system-status__service-name";
                          h5.textContent = service.name;
                        }),
                        createElement("span", (statusChip) => {
                          statusChip.className = `chip chip--${
                            service.status === "running"
                              ? "success"
                              : service.status === "degraded"
                                ? "pending"
                                : "disabled"
                          }`;
                          statusChip.textContent = service.status.toUpperCase();
                        }),
                      );
                    }),
                    createElement("p", (meta) => {
                      meta.className = "system-status__service-meta";
                      meta.textContent = `PID ${service.pid} · ${service.command}`;
                    }),
                    createElement("p", (meta) => {
                      meta.className = "system-status__service-meta";
                      meta.textContent = serviceProcess
                        ? `Process: ${formatProcessPercent(serviceProcess.cpuPercent)} CPU · ${formatProcessPercent(serviceProcess.memoryPercent)} MEM · ${serviceProcess.user}`
                        : service.description;
                    }),
                    createElement("button", (button) => {
                      button.type = "button";
                      button.className = "secondary system-status__service-button";
                      button.textContent = "View logs";
                      button.addEventListener("click", () => {
                        openSystemStatusLogDialog(service.id);
                      });
                    }),
                  );
                }),
              );
            }
          }

          if (processes.length > 0) {
            serviceList.append(
              createElement("h5", (title) => {
                title.className = "system-status__subsection-title";
                title.textContent = "Top CPU processes";
              }),
            );
            for (const process of processes) {
              serviceList.append(
                createElement("article", (processItem) => {
                  processItem.className = "system-status__service-item";
                  processItem.append(
                    createElement("div", (processHead) => {
                      processHead.className = "system-status__service-item-head";
                      processHead.append(
                        createElement("h5", (name) => {
                          name.className = "system-status__service-name";
                          name.textContent = process.command;
                        }),
                        createElement("span", (chip) => {
                          chip.className = `chip chip--${metricTone(process.cpuPercent) === "warning" ? "pending" : metricTone(process.cpuPercent)}`;
                          chip.textContent = `${formatProcessPercent(process.cpuPercent)} CPU`;
                        }),
                      );
                    }),
                    createElement("p", (meta) => {
                      meta.className = "system-status__service-meta";
                      meta.textContent = `PID ${process.pid} · PPID ${process.ppid} · ${process.user} · state ${process.state || "unknown"}`;
                    }),
                    createElement("p", (meta) => {
                      meta.className = "system-status__service-meta";
                      meta.textContent = `Memory ${formatProcessPercent(process.memoryPercent)}${process.elapsed ? ` · elapsed ${process.elapsed}` : ""}`;
                    }),
                  );
                }),
              );
            }
          } else if (hasVmStatsLoadedSection(selectedSnapshot, "processes")) {
            serviceList.append(createInlineNotice("No process rows were returned."));
          }
        }),
      );
    });
  }

  function createPortsSection(): HTMLElement {
    return createElement("section", (portsSection) => {
      portsSection.className = "system-status__subsection";
      portsSection.append(
        createElement("h4", (title) => {
          title.className = "system-status__subsection-title";
          title.textContent = "Listening ports";
        }),
        createElement("div", (ports) => {
          ports.className = "system-status__ports-list";
          const listeningPorts = selectedSnapshot?.listeningPorts ?? [];
          if (listeningPorts.length === 0) {
            ports.append(
              createInlineNotice(
                selectedSnapshot && hasVmStatsLoadedSection(selectedSnapshot, "ports")
                  ? "No open listening ports are being reported."
                  : "Port listener data is still loading.",
              ),
            );
            return;
          }

          const sortedPorts = [...listeningPorts].sort((lhs, rhs) => {
            const lhsRank = `${lhs.protocol}-${lhs.port.toString().padStart(5, "0")}`;
            const rhsRank = `${rhs.protocol}-${rhs.port.toString().padStart(5, "0")}`;
            return lhsRank.localeCompare(rhsRank);
          });

          for (const port of sortedPorts) {
            const ownsService = selectedSnapshot?.services.find((candidate) => candidate.id === port.serviceId);
            const owner = ownsService ? ownsService.name : port.serviceId || "No owner reported";
            ports.append(
              createElement("article", (portItem) => {
                portItem.className = "system-status__port-row";
                portItem.append(
                  createElement("div", (line) => {
                    line.className = "system-status__port-line";
                    line.append(
                      createElement("span", (proto) => {
                        proto.className = "system-status__port-protocol";
                        proto.textContent = port.protocol.toUpperCase();
                      }),
                      createElement("strong", (endpoint) => {
                        endpoint.className = "system-status__port-endpoint";
                        endpoint.textContent = `${port.localAddress}:${port.port}`;
                      }),
                    );
                  }),
                  createElement("p", (processLine) => {
                    processLine.className = "system-status__port-process";
                    processLine.textContent = port.pid > 0
                      ? `${port.processName} (${port.pid}) · ${owner}`
                      : owner;
                  }),
                  createElement("p", (desc) => {
                    desc.className = "system-status__port-description";
                    desc.textContent = port.description;
                  }),
                );
              }),
            );
          }
        }),
      );
    });
  }

  function createLogsSection(): HTMLElement {
    return createElement("section", (logSection) => {
      logSection.className = "system-status__subsection";
      logSection.append(
        createElement("div", (head) => {
          head.className = "system-status__subsection-head";
          head.append(
            createElement("div", (copy) => {
              copy.append(
                createElement("h4", (title) => {
                  title.className = "system-status__subsection-title";
                  title.textContent = "/var/log files";
                }),
                createElement("p", (meta) => {
                  meta.className = "section-muted";
                  meta.textContent = systemStatusLogRange === "today"
                    ? "Showing files modified today."
                    : "Showing all returned log files.";
                }),
              );
            }),
            createLogRangeControl(),
          );
        }),
        createElement("div", (sourceList) => {
          sourceList.className = "system-status__log-sources";
          const files = selectedSnapshot?.logFiles ?? [];
          if (files.length === 0) {
            sourceList.append(
              createInlineNotice(
                selectedSnapshot && hasVmStatsLoadedSection(selectedSnapshot, VM_STATS_LOGS_SECTION)
                  ? "No /var/log files were returned."
                  : "Log file inventory is still loading.",
              ),
            );
            return;
          }

          for (const file of files) {
            const entries = selectedSnapshot?.logFileContents[file.path] ?? [];
            const hasLogResult = Object.prototype.hasOwnProperty.call(selectedSnapshot?.logFileContents ?? {}, file.path);
            const isLoadingLogs = systemStatusLogFileLoadingPath === file.path;
            sourceList.append(
              createElement("article", (source) => {
                source.className = "system-status__log-source";
                source.append(
                  createElement("div", (copy) => {
                    copy.append(
                      createElement("strong", (name) => {
                        name.textContent = file.name;
                      }),
                      createElement("p", (meta) => {
                        meta.className = "section-muted";
                        meta.textContent = isLoadingLogs
                          ? "Loading file..."
                          : hasLogResult
                            ? entries.length > 0
                              ? `${entries.length} log entr${entries.length === 1 ? "y" : "ies"} returned`
                              : "No lines returned"
                            : `${formatBytes(file.sizeBytes)}${file.modifiedAt ? ` · ${formatStamp(file.modifiedAt)}` : ""}`;
                      }),
                    );
                  }),
                  createElement("button", (button) => {
                    button.type = "button";
                    button.className = "secondary";
                    button.textContent = hasLogResult ? "Refresh" : "Open";
                    button.disabled = isLoadingLogs;
                    button.addEventListener("click", () => {
                      openSystemStatusLogFileDialog(file.path);
                    });
                  }),
                );
              }),
            );
          }
        }),
      );
    });
  }

  function createLogFileDialog(): HTMLElement | null {
    if (!systemStatusLogFileDialogPath || !selectedSnapshot) {
      return null;
    }
    const filePath = systemStatusLogFileDialogPath;
    const file = selectedSnapshot.logFiles.find((entry) => entry.path === filePath) ?? {
      path: filePath,
      name: filePath.replace(/^\/var\/log\//, ""),
      sizeBytes: 0,
      modifiedAt: "",
    };
    const logs = selectedSnapshot.logFileContents[filePath] ?? [];
    const logsLoading = systemStatusLogFileLoadingPath === filePath;
    return createElement("div", (backdrop) => {
      backdrop.className = "system-status__log-dialog-backdrop";
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) {
          closeSystemStatusLogFileDialog();
        }
      });
      backdrop.append(
        createElement("article", (dialog) => {
          dialog.className = "system-status__log-dialog";
          dialog.setAttribute("role", "dialog");
          dialog.setAttribute("aria-modal", "true");
          dialog.setAttribute("aria-label", `Log file ${file.name}`);
          dialog.append(
            createElement("div", (head) => {
              head.className = "system-status__log-dialog-head";
              head.append(
                createElement("div", (copy) => {
                  copy.append(
                    createElement("span", (eyebrow) => {
                      eyebrow.className = "system-status__eyebrow";
                      eyebrow.textContent = "/var/log";
                    }),
                    createElement("h3", (title) => {
                      title.textContent = file.name;
                    }),
                    createElement("p", (meta) => {
                      meta.className = "section-muted";
                      meta.textContent = `${file.path}${file.sizeBytes ? ` · ${formatBytes(file.sizeBytes)}` : ""}`;
                    }),
                  );
                }),
                createElement("div", (actions) => {
                  actions.className = "system-status__dialog-actions";
                  actions.append(
                    createLogRangeControl(),
                    createElement("button", (button) => {
                      button.type = "button";
                      button.className = "secondary";
                      button.textContent = "Close";
                      button.addEventListener("click", () => {
                        closeSystemStatusLogFileDialog();
                      });
                    }),
                  );
                }),
              );
            }),
            createElement("div", (logList) => {
              logList.className = "system-status__log-list system-status__log-list--dialog";
              if (systemStatusLogFileError && systemStatusLogFileDialogPath === filePath) {
                logList.append(createInlineNotice(`Unable to load log file: ${systemStatusLogFileError}`, "error"));
              }
              if (logsLoading) {
                logList.append(createInlineNotice("Loading log file..."));
              }
              if (logs.length === 0) {
                if (!logsLoading) {
                  logList.append(createInlineNotice("No lines were returned for this log file."));
                }
                return;
              }
              for (const logLine of logs) {
                logList.append(
                  createElement("article", (entry) => {
                    entry.className = "system-status__log-entry system-status__log-entry--info";
                    entry.append(
                      createElement("p", (message) => {
                        message.className = "system-status__log-message";
                        message.textContent = logLine.message;
                      }),
                    );
                  }),
                );
              }
            }),
          );
        }),
      );
    });
  }

  function formatHardwareDetailLabel(key: string): string {
    return key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function formatHardwareDetailValue(value: unknown): { text: string; multiline: boolean } {
    if (value === null || value === undefined) {
      return { text: "Not reported", multiline: false };
    }
    if (typeof value === "boolean") {
      return { text: value ? "true" : "false", multiline: false };
    }
    if (typeof value === "number") {
      return { text: Number.isFinite(value) ? String(value) : "Not reported", multiline: false };
    }
    if (typeof value === "string") {
      const text = value.trim();
      return {
        text: text || "Not reported",
        multiline: text.includes("\n") || text.length > 180,
      };
    }
    if (Array.isArray(value)) {
      if (value.length === 0) {
        return { text: "None", multiline: false };
      }
      const primitiveItems = value.filter((entry) => entry === null || typeof entry !== "object");
      if (primitiveItems.length === value.length) {
        const text = primitiveItems.map((entry) => String(entry)).join(", ");
        return { text, multiline: text.length > 180 };
      }
      return { text: `${value.length} item${value.length === 1 ? "" : "s"}`, multiline: false };
    }
    const record = asRecord(value);
    if (record) {
      const count = Object.keys(record).length;
      return { text: `${count} field${count === 1 ? "" : "s"}`, multiline: false };
    }
    return { text: String(value), multiline: false };
  }

  function flattenHardwareDetailRows(
    value: unknown,
    prefix = "",
    depth = 0,
  ): Array<{ label: string; value: string; multiline: boolean }> {
    const record = asRecord(value);
    if (!record) {
      const formatted = formatHardwareDetailValue(value);
      return [{ label: prefix || "Value", value: formatted.text, multiline: formatted.multiline }];
    }

    const rows: Array<{ label: string; value: string; multiline: boolean }> = [];
    for (const [key, entry] of Object.entries(record)) {
      const label = prefix ? `${prefix}.${formatHardwareDetailLabel(key)}` : formatHardwareDetailLabel(key);
      const nested = asRecord(entry);
      if (nested && depth < 1 && !Array.isArray(entry)) {
        rows.push(...flattenHardwareDetailRows(entry, label, depth + 1));
        continue;
      }
      const formatted = formatHardwareDetailValue(entry);
      rows.push({ label, value: formatted.text, multiline: formatted.multiline });
    }
    return rows;
  }

  function createHardwareNodeDetails(details: unknown): HTMLElement {
    return createElement("div", (panel) => {
      panel.className = "system-status__hardware-node-details";
      const rows = flattenHardwareDetailRows(details);
      if (rows.length === 0) {
        panel.append(createInlineNotice("No detail fields were returned for this device."));
        return;
      }
      for (const row of rows) {
        panel.append(
          createElement("div", (detailRow) => {
            detailRow.className = row.multiline
              ? "system-status__hardware-detail-row system-status__hardware-detail-row--multiline"
              : "system-status__hardware-detail-row";
            detailRow.append(
              createElement("span", (label) => {
                label.className = "system-status__hardware-detail-key";
                label.textContent = row.label;
              }),
            );
            if (row.multiline) {
              detailRow.append(
                createElement("pre", (value) => {
                  value.className = "system-status__hardware-detail-pre";
                  value.textContent = row.value;
                }),
              );
            } else {
              detailRow.append(
                createElement("span", (value) => {
                  value.className = "system-status__hardware-detail-value";
                  value.textContent = row.value;
                }),
              );
            }
          }),
        );
      }
    });
  }

  function createHardwareTreeNode(node: VmHardwareTreeNode, depth: number): HTMLElement {
    return createElement("div", (item) => {
      const hasDetails = depth > 0 && node.details !== undefined && node.details !== null;
      const hasChildren = (node.children?.length ?? 0) > 0;
      const isExpanded = hasDetails && systemStatusHardwareExpandedNodeId === node.id;
      item.className = `system-status__hardware-tree-item${isExpanded ? " system-status__hardware-tree-item--expanded" : ""}`;
      item.style.setProperty("--hardware-depth", String(depth));
      item.setAttribute("role", "treeitem");
      item.setAttribute("aria-level", String(depth + 1));
      if (hasDetails) {
        item.setAttribute("aria-expanded", String(isExpanded));
      }
      const row = createElement(hasDetails ? "button" : "div", (rowElement) => {
        rowElement.className = hasDetails
          ? "system-status__hardware-tree-row system-status__hardware-tree-row--button"
          : "system-status__hardware-tree-row";
        if (rowElement instanceof HTMLButtonElement) {
          rowElement.type = "button";
          rowElement.addEventListener("click", () => {
            setSystemStatusHardwareExpandedNode(node.id);
          });
        }
        rowElement.append(
          createElement("span", (indicator) => {
            indicator.className = "system-status__hardware-tree-indicator";
            indicator.textContent = hasDetails ? (isExpanded ? "v" : ">") : hasChildren ? "v" : "";
            indicator.setAttribute("aria-hidden", "true");
          }),
          createElement("span", (label) => {
            label.className = "system-status__hardware-tree-label";
            label.textContent = node.label;
          }),
        );
        if (node.meta) {
          rowElement.append(
            createElement("span", (meta) => {
              meta.className = "system-status__hardware-tree-meta";
              meta.textContent = node.meta ?? "";
            }),
          );
        }
      });
      item.append(row);
      if (isExpanded) {
        item.append(createHardwareNodeDetails(node.details));
      }
      if (hasChildren) {
        item.append(
          createElement("div", (children) => {
            children.className = "system-status__hardware-tree-children";
            children.setAttribute("role", "group");
            for (const child of node.children ?? []) {
              children.append(createHardwareTreeNode(child, depth + 1));
            }
          }),
        );
      }
    });
  }

  function createHardwareTreeView(hardware: VmHardwareInfo): HTMLElement {
    return createElement("div", (tree) => {
      tree.className = "system-status__hardware-tree";
      tree.setAttribute("role", "tree");
      const nodes = buildVmHardwareTree(hardware);
      if (nodes.length === 0) {
        tree.append(createInlineNotice("No hardware tree nodes could be built from this payload."));
        return;
      }
      for (const node of nodes) {
        tree.append(createHardwareTreeNode(node, 0));
      }
    });
  }

  function createHardwareDialog(): HTMLElement | null {
    if (!systemStatusHardwareDialogOpen || !selectedSnapshot) {
      return null;
    }
    const hardware = selectedSnapshot.hardware;
    const summary = summarizeVmHardware(hardware);
    return createElement("div", (backdrop) => {
      backdrop.className = "system-status__log-dialog-backdrop";
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) {
          closeSystemStatusHardwareDialog();
        }
      });
      backdrop.append(
        createElement("article", (dialog) => {
          dialog.className = "system-status__hardware-dialog";
          dialog.setAttribute("role", "dialog");
          dialog.setAttribute("aria-modal", "true");
          dialog.setAttribute("aria-label", "Full hardware inventory");
          dialog.append(
            createElement("div", (head) => {
              head.className = "system-status__log-dialog-head";
              head.append(
                createElement("div", (copy) => {
                  copy.append(
                    createElement("span", (eyebrow) => {
                      eyebrow.className = "system-status__eyebrow";
                      eyebrow.textContent = "Hardware inventory";
                    }),
                    createElement("h3", (title) => {
                      title.textContent = selectedSystem ? selectedSystem.name : "Selected system";
                    }),
                    createElement("p", (meta) => {
                      meta.className = "section-muted";
                      meta.textContent = summary?.rawDetail ?? "Waiting for hardware detail.";
                    }),
                  );
                }),
                createElement("div", (actions) => {
                  actions.className = "system-status__dialog-actions";
                  actions.append(
                    createElement("button", (button) => {
                      button.type = "button";
                      button.className = "secondary";
                      button.textContent = systemStatusHardwareLoading ? "Refreshing..." : "Refresh full";
                      button.disabled = systemStatusHardwareLoading;
                      button.addEventListener("click", () => {
                        void loadSystemStatusHardwareDetails(true);
                      });
                    }),
                    createElement("button", (button) => {
                      button.type = "button";
                      button.className = "secondary";
                      button.textContent = "Close";
                      button.addEventListener("click", () => {
                        closeSystemStatusHardwareDialog();
                      });
                    }),
                  );
                }),
              );
            }),
            createElement("div", (body) => {
              body.className = "system-status__hardware-dialog-body";
              body.addEventListener("scroll", () => {
                rememberSystemStatusHardwareDialogScrollTop(body.scrollTop);
              }, { passive: true });
              if (systemStatusHardwareError) {
                body.append(createInlineNotice(`Unable to load hardware inventory: ${systemStatusHardwareError}`, "error"));
              }
              if (systemStatusHardwareLoading && !hardware) {
                body.append(createInlineNotice("Loading full hardware inventory..."));
              }
              if (!hardware) {
                if (!systemStatusHardwareLoading) {
                  body.append(createInlineNotice("No hardware inventory has been returned."));
                }
                return;
              }
              body.append(
                createHardwareTreeView(hardware),
              );
            }),
          );
        }),
      );
    });
  }

  function createLogDialog(): HTMLElement | null {
    if (!systemStatusLogDialogServiceId || !selectedSnapshot) {
      return null;
    }
    const dialogServiceId = systemStatusLogDialogServiceId;
    const service = selectedSnapshot.services.find((entry) => entry.id === dialogServiceId)
      ?? selectedSnapshot.services.find((entry) => getServiceLogAliases(entry).includes(dialogServiceId))
      ?? selectedService
      ?? null;
    if (!service) {
      return null;
    }
    const logs = getServiceLogEntries(service);
    const logsLoading = isServiceLogLoading(service);
    return createElement("div", (backdrop) => {
      backdrop.className = "system-status__log-dialog-backdrop";
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) {
          closeSystemStatusLogDialog();
        }
      });
      backdrop.append(
        createElement("article", (dialog) => {
          dialog.className = "system-status__log-dialog";
          dialog.setAttribute("role", "dialog");
          dialog.setAttribute("aria-modal", "true");
          dialog.setAttribute("aria-label", `Logs for ${service.name}`);
          dialog.append(
            createElement("div", (head) => {
              head.className = "system-status__log-dialog-head";
              head.append(
                createElement("div", (copy) => {
                  copy.append(
                    createElement("span", (eyebrow) => {
                      eyebrow.className = "system-status__eyebrow";
                      eyebrow.textContent = "Service logs";
                    }),
                    createElement("h3", (title) => {
                      title.textContent = service.name;
                    }),
                  );
                }),
                createElement("div", (actions) => {
                  actions.className = "system-status__dialog-actions";
                  actions.append(
                    createLogRangeControl(),
                    createElement("button", (button) => {
                      button.type = "button";
                      button.className = "secondary";
                      button.textContent = "Close";
                      button.addEventListener("click", () => {
                        closeSystemStatusLogDialog();
                      });
                    }),
                  );
                }),
              );
            }),
            createElement("div", (logList) => {
              logList.className = "system-status__log-list system-status__log-list--dialog";
              if (systemStatusLogsError && systemStatusLogDialogServiceId === service.id) {
                logList.append(createInlineNotice(`Unable to load logs: ${systemStatusLogsError}`, "error"));
              }
              if (logsLoading) {
                logList.append(createInlineNotice("Loading logs for this service..."));
              }
              if (logs.length === 0) {
                if (!logsLoading) {
                  logList.append(createInlineNotice("No log entries were returned for this service."));
                }
                return;
              }
              for (const logLine of logs) {
                logList.append(
                  createElement("article", (entry) => {
                    entry.className = `system-status__log-entry system-status__log-entry--${logLine.severity}`;
                    entry.append(
                      createElement("div", (meta) => {
                        meta.className = "system-status__log-meta";
                        meta.append(
                          createElement("span", (severity) => {
                            severity.className = "system-status__log-severity";
                            severity.textContent = logLine.severity.toUpperCase();
                          }),
                          createElement("span", (time) => {
                            time.className = "section-muted";
                            time.textContent = formatStamp(logLine.timestamp);
                          }),
                        );
                      }),
                      createElement("p", (message) => {
                        message.className = "system-status__log-message";
                        message.textContent = logLine.message;
                      }),
                    );
                  }),
                );
              }
            }),
          );
        }),
      );
    });
  }
}


function createAuthGatewayPage(): HTMLElement {
  const accounts = getActiveAuthAccounts();
  const activeRecord = getActiveFormAccount();
  const activeAuthGatewayApp = getEditingAuthGatewayApp();
  const authGatewayAppsSorted = [...authGatewayApps].sort((lhs, rhs) => lhs.slug.localeCompare(rhs.slug));

  const scopeLabel = state.activeGateway === "internal" ? "Internal" : "External";

  const section = createElement("section", (root) => {
    root.className = "section-card";
    root.append(
      createElement("div", (sectionHead) => {
        sectionHead.className = "section-title-wrap";
        sectionHead.append(
          createElement("h2", (h2) => {
            h2.textContent = "Auth Gateway Accounts";
            h2.append(createCountBadge(accounts.length));
          }),
          createElement("p", (p) => {
            p.className = "section-muted";
            p.textContent = `Manage accounts for ${scopeLabel} and External auth gateways separately.`;
          }),
        );
      }),
      createElement("div", (scopePicker) => {
        scopePicker.className = "inline-actions";
        scopePicker.append(
          createElement("button", (button) => {
            button.type = "button";
            button.className =
              state.activeGateway === "internal" ? "secondary" : "";
            button.textContent = "Internal";
            button.addEventListener("click", () => {
              setActiveGateway("internal");
            });
          }),
          createElement("button", (button) => {
            button.type = "button";
            button.className =
              state.activeGateway === "external" ? "secondary" : "";
            button.textContent = "External";
            button.addEventListener("click", () => {
              setActiveGateway("external");
            });
          }),
        );
      }),
    );

    const accountListTitleRow = createElement("div", (row) => {
      row.className = "section-title-wrap";
      row.append(
        createElement("h3", (h3) => {
          h3.textContent = "Accounts";
        }),
        createElement("button", (button) => {
          button.type = "button";
          button.className = "secondary";
          button.textContent = "New account";
          button.addEventListener("click", () => {
            editingAuthAccountId = null;
            render();
          });
        }),
      );
    });

    const accountsList = createElement("div", (grid) => {
      grid.className = "records-grid";
      for (const account of accounts) {
        grid.append(createAuthCard(account));
      }
      if (accounts.length === 0) {
        grid.append(
          createElement("p", (p) => {
            p.className = "section-muted";
            p.textContent = "No accounts yet. Use New account to seed the list.";
          }),
        );
      }
    });

    const accountForm = createElement("form", (formElement) => {
      formElement.className = "form-card";
      formElement.innerHTML = `
        <div class="grid-two">
          <label>
            Username
            <input name="username" required placeholder="operator-1" />
          </label>
          <label>
            Display Name
            <input name="displayName" required placeholder="Operator One" />
          </label>
          <label>
            Email
            <input name="email" required type="email" placeholder="operator@internal" />
          </label>
          <label>
            Role
            <input name="role" required placeholder="Administrator" />
          </label>
          <label>
            Status
            <select name="status"></select>
          </label>
          <label>
            Last active
            <input name="lastActive" placeholder="2026-06-03T00:00:00Z" />
          </label>
        </div>
        <label>
          Notes
          <textarea name="notes" rows="3" placeholder="Team, scope, owner notes"></textarea>
        </label>
        <div class="inline-actions form-actions">
          <button type="submit">Save account</button>
          <button class="secondary" type="button" data-reset-form>Cancel</button>
        </div>
      `;

      const statusSelect = formElement.querySelector<HTMLSelectElement>("select[name='status']");
      if (statusSelect) {
        for (const option of ACCOUNT_STATUSES) {
          statusSelect.append(
            createElement("option", (node) => {
              node.value = option;
              node.textContent = option;
            }),
          );
        }
      }

      const data = activeRecord || {
        id: "",
        username: "",
        displayName: "",
        email: "",
        role: "",
        status: "pending",
        lastActive: "",
        notes: "",
        updatedAt: nowStamp(),
      };
      setValue(formElement, "username", data.username);
      setValue(formElement, "displayName", data.displayName);
      setValue(formElement, "email", data.email);
      setValue(formElement, "role", data.role);
      setValue(formElement, "status", data.status);
      setValue(formElement, "lastActive", data.lastActive);
      setValue(formElement, "notes", data.notes);

      const title = createElement("h3", (h3) => {
        h3.textContent = activeRecord ? "Update account" : "Create account";
      });
      formElement.prepend(title);

      formElement.addEventListener("submit", (event) => {
        event.preventDefault();
        upsertAuthAccount(formElement);
      });

      const resetButton = formElement.querySelector<HTMLButtonElement>("[data-reset-form]");
      if (resetButton) {
        resetButton.addEventListener("click", () => {
          editingAuthAccountId = null;
          render();
        });
      }

      if (activeRecord) {
        const submitButton = formElement.querySelector<HTMLButtonElement>("button[type='submit']");
        if (submitButton) {
          submitButton.textContent = "Update account";
        }
      }
    });

    const appSection = createElement("article", (appContainer) => {
      appContainer.className = "record-card";
      appContainer.append(
        createElement("div", (header) => {
          header.className = "section-title-wrap";
          header.append(
            createElement("h3", (h3) => {
              h3.textContent = "Auth Gateway App Registry";
            }),
            createElement("span", (meta) => {
              meta.className = "section-muted";
              meta.textContent = `${authGatewayApps.length} of ${authGatewayAppsTotal} entries`;
            }),
          );
        }),
        createElement("div", (toolbar) => {
          toolbar.className = "inline-actions";
          toolbar.append(
            createElement("label", (label) => {
              label.className = "inline-actions";
              label.textContent = "Filter:";
              const select = createElement("select", (node) => {
                for (const filter of AUTH_APP_FILTERS) {
                  node.append(
                    createElement("option", (option) => {
                      option.value = filter;
                      option.textContent = filter;
                      option.selected = filter === authGatewayAppsFilter;
                    }),
                  );
                }
              });
              select.addEventListener("change", () => {
                const nextFilter = select.value;
                if (isAuthAppFilter(nextFilter)) {
                  authGatewayAppsFilter = nextFilter;
                }
                void loadAuthGatewayApps(true);
              });
              label.append(select);
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.textContent = "Reload apps";
              button.addEventListener("click", () => {
                void loadAuthGatewayApps(true);
              });
            }),
          );
        }),
      );

      if (authGatewayAppsSorted.length === 0) {
        appContainer.append(
          createElement("p", (p) => {
            p.className = "section-muted";
            p.textContent = authGatewayAppsLoading
              ? "Loading auth gateway apps..."
              : "No auth gateway apps found. Use the form to add one.";
          }),
        );
      }

      for (const app of authGatewayAppsSorted) {
        appContainer.append(
          createElement("article", (entryCard) => {
            entryCard.className = `record-card${app.slug === editingAuthGatewayAppSlug ? " module-card--active" : ""}`;
            entryCard.append(
              createElement("header", (header) => {
                header.className = "record-card__top";
                header.append(
                  createElement("h4", (h4) => {
                    h4.textContent = app.slug;
                  }),
                  createElement("span", (chip) => {
                    chip.className = `chip chip--${app.enabled ? "success" : "error"}`;
                    chip.textContent = app.enabled ? "enabled" : "disabled";
                  }),
                );
              }),
              createElement("div", (meta) => {
                meta.className = "record-meta";
                meta.append(
                  createElement("p", (p) => {
                    p.textContent = app.display_name || "-";
                  }),
                  createElement("p", (p) => {
                    p.textContent = `Primary URL: ${app.base_url || "-"}`;
                  }),
                  createElement("p", (p) => {
                    p.textContent = `Module key: ${app.module_key || "-"}`;
                  }),
                  createElement("p", (p) => {
                    p.textContent = `Updated ${formatStamp(app.updated_at)}`;
                  }),
                );
              }),
              createElement("div", (actions) => {
                actions.className = "inline-actions";
                actions.append(
                  createElement("button", (button) => {
                    button.type = "button";
                    button.textContent = "Edit";
                    button.addEventListener("click", () => {
                      editingAuthGatewayAppSlug = app.slug;
                      render();
                    });
                  }),
                  createElement("button", (button) => {
                    button.type = "button";
                    button.className = "secondary";
                    button.textContent = "Reload";
                    button.addEventListener("click", () => {
                      void loadAuthGatewayApp(app.slug);
                    });
                  }),
                  createElement("button", (button) => {
                    button.type = "button";
                    button.className = "secondary";
                    button.textContent = app.enabled ? "Disable" : "Enable";
                    button.addEventListener("click", () => {
                      void setAuthGatewayAppEnabled(app, !app.enabled);
                    });
                  }),
                  createElement("button", (button) => {
                    button.type = "button";
                    button.className = "secondary";
                    button.textContent = "Copy slug";
                    button.addEventListener("click", () => {
                      void navigator.clipboard?.writeText(app.slug);
                      setToast(`Copied ${app.slug}`, "success");
                    });
                  }),
                );
              }),
            );
          }),
        );
      }
    });

    const appForm = createElement("form", (formElement) => {
      formElement.className = "form-card";
      formElement.innerHTML = `
        <div class="section-title-wrap">
          <h3>${activeAuthGatewayApp ? "Update auth app" : "Create auth app"}</h3>
        </div>
        <div class="grid-two">
          <label>
            Slug
            <input name="auth_app_slug" required placeholder="mfe-internal-app" />
          </label>
          <label>
            Display name
            <input name="auth_app_display_name" required placeholder="Internal Application" />
          </label>
          <label>
            Base URL
            <input name="auth_app_base_url" required placeholder="https://internal.example" />
          </label>
          <label>
            Enabled
            <select name="auth_app_enabled"></select>
          </label>
          <label>
            Module key
            <input name="auth_app_module_key" placeholder="mfe-internal-app" />
          </label>
        </div>
        <label>
          Base URLs (one per line or comma-separated)
          <textarea name="auth_app_base_urls" rows="4" placeholder="https://internal.example
https://internal.example.backup"></textarea>
        </label>
        <div class="inline-actions form-actions">
          <button type="submit">Save auth app</button>
          <button class="secondary" type="button" data-reset-auth-form>Clear</button>
        </div>
      `;

      const enabledSelect = formElement.querySelector<HTMLSelectElement>("select[name='auth_app_enabled']");
      if (enabledSelect) {
        enabledSelect.append(
          createElement("option", (node) => {
            node.value = "true";
            node.textContent = "enabled";
            node.selected = !activeAuthGatewayApp || activeAuthGatewayApp.enabled;
          }),
          createElement("option", (node) => {
            node.value = "false";
            node.textContent = "disabled";
            node.selected = Boolean(activeAuthGatewayApp && !activeAuthGatewayApp.enabled);
          }),
        );
      }

      const slugInput = formElement.querySelector<HTMLInputElement>("input[name='auth_app_slug']");
      if (slugInput) {
        slugInput.readOnly = Boolean(activeAuthGatewayApp);
      }

      if (activeAuthGatewayApp) {
        setValue(formElement, "auth_app_slug", activeAuthGatewayApp.slug);
        setValue(formElement, "auth_app_display_name", activeAuthGatewayApp.display_name);
        setValue(formElement, "auth_app_base_url", activeAuthGatewayApp.base_url);
        setValue(formElement, "auth_app_module_key", activeAuthGatewayApp.module_key ?? "");
        setValue(formElement, "auth_app_base_urls", activeAuthGatewayApp.base_urls.join("\n"));
        if (enabledSelect) {
          enabledSelect.value = activeAuthGatewayApp.enabled ? "true" : "false";
        }
      }

      formElement.addEventListener("submit", (event) => {
        event.preventDefault();
        void upsertAuthGatewayAppFromForm(formElement);
      });

      const resetButton = formElement.querySelector<HTMLButtonElement>("[data-reset-auth-form]");
      if (resetButton) {
        resetButton.addEventListener("click", () => {
          editingAuthGatewayAppSlug = null;
          render();
        });
      }
    });

    root.append(
      accountListTitleRow,
      accountsList,
      accountForm,
      createElement("article", (appWrap) => {
        appWrap.className = "record-card";
        appWrap.append(
          createElement("div", (appHeading) => {
            appHeading.className = "section-title-wrap";
            appHeading.append(
              createElement("h3", (h3) => {
                h3.textContent = "Auth Gateway App Registry";
              }),
              createElement("span", (meta) => {
                meta.className = "section-muted";
                meta.textContent = `${authGatewayApps.length} of ${authGatewayAppsTotal} entries`;
              }),
            );
          }),
          createElement("div", (layout) => {
            layout.className = "module-management-grid";
            layout.append(appSection, appForm);
          }),
        );
      }),
    );
  });

  return section;

  function createAuthCard(account: AuthGatewayAccount): HTMLElement {
    return createElement("article", (card) => {
      card.className = "record-card";
      card.append(
        createElement("header", (header) => {
          header.className = "record-card__top";
          header.append(
            createElement("h4", (h4) => {
              h4.textContent = account.displayName || account.username;
            }),
            createElement("span", (chip) => {
              chip.className = `chip chip--${account.status}`;
              chip.textContent = account.status;
            }),
          );
        }),
      );
      card.append(
        createElement("div", (meta) => {
          meta.className = "record-meta";
          meta.append(
            createElement("p", (p) => {
              p.textContent = `${account.username} · ${account.email}`;
            }),
            createElement("p", (p) => {
              p.textContent = `${account.role} · Last active ${account.lastActive}`;
            }),
            createElement("p", (p) => {
              p.textContent = `Updated ${formatStamp(account.updatedAt)}`;
            }),
          );
        }),
        createElement("p", (note) => {
          note.className = "section-muted";
          note.textContent = account.notes || "No notes";
        }),
        createElement("div", (actions) => {
          actions.className = "inline-actions";
          actions.append(
            createElement("button", (button) => {
              button.type = "button";
              button.textContent = "Edit";
              button.addEventListener("click", () => {
                editingAuthAccountId = account.id;
                render();
              });
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "danger";
              button.textContent = "Delete";
              button.addEventListener("click", () => {
                if (window.confirm(`Delete account ${account.username}?`)) {
                  deleteAuthAccount(account.id);
                }
              });
            }),
          );
        }),
      );
    });
  }
}


function createMfeManagementPage(): HTMLElement {
  const selectedModuleKey = mfeRegistryConfig.selectedModuleKey;
  const isMobileDetailView = isMobileViewport();
  const selectedModuleDetailsLoading = isMfeModuleDetailsLoading(selectedModuleKey);
  const sortedMfeCatalog = [...state.mfeCatalog].sort((left, right) => {
    const dateCompare = compareDateStringsByPreference(left.updated_at, right.updated_at);
    return dateCompare !== 0 ? dateCompare : left.module_key.localeCompare(right.module_key);
  });
  const selectedDetails =
    selectedModuleKey && mfeRegistryDetails && mfeRegistryDetails.module.module_key === selectedModuleKey
      ? mfeRegistryDetails
      : null;
  const selectedModule = selectedModuleKey
    ? sortedMfeCatalog.find((entry) => entry.module_key === selectedModuleKey) ?? null
    : null;
  const modulePageSize = normalizePageSize(
    mfeRegistryConfig.pageSize,
    MFE_MODULE_PAGE_SIZE_OPTIONS,
    DEFAULT_MFE_MODULE_PAGE_SIZE,
  );
  const moduleOffset = normalizeOffsetValue(mfeRegistryConfig.offset);
  const moduleTotal = Math.max(mfeCatalogTotal, moduleOffset + state.mfeCatalog.length);
  const modulePageCount = Math.max(1, Math.ceil(moduleTotal / modulePageSize));
  const modulePage = Math.floor(moduleOffset / modulePageSize) + 1;

  const section = createElement("section", (sectionRoot) => {
    sectionRoot.className = "section-card mfe-management-page";
    sectionRoot.append(
      createElement("div", (titleBar) => {
        titleBar.className = "section-title-wrap";
        titleBar.append(
          createElement("h2", (h2) => {
            h2.textContent = "MFE Management";
            h2.append(createCountBadge(moduleTotal));
          }),
          createElement("p", (p) => {
            p.className = "section-muted";
            p.textContent = isBusy()
              ? "Loading registry resources..."
              : "Browse modules in the registry, then publish/promote versions.";
          }),
        );
      }),
      createElement("div", (toolbar) => {
        toolbar.className = "form-card module-browser-toolbar";
        toolbar.innerHTML = `
          <div class="section-title-wrap">
            <h3>Module browser</h3>
            <p class="section-muted">${formatPaginationRange(moduleOffset, state.mfeCatalog.length, moduleTotal, "module(s)")}</p>
          </div>
          <div class="grid-two">
            <label>
              Search module key / provider / component
              <input name="query" type="search" placeholder="example-mfe" />
            </label>
            <label>
              Channel
              <select name="channel"></select>
            </label>
            <label>
              Page size
              <select name="page_size"></select>
            </label>
          </div>
          <div class="inline-actions form-actions">
            <button type="button" data-refresh>Reload modules</button>
          </div>
        `;

        const queryInput = toolbar.querySelector<HTMLInputElement>("input[name='query']");
        const channelSelect = toolbar.querySelector<HTMLSelectElement>("select[name='channel']");
        const pageSizeSelect = toolbar.querySelector<HTMLSelectElement>("select[name='page_size']");
        const refreshButton = toolbar.querySelector<HTMLButtonElement>("[data-refresh]");

        if (queryInput) {
          queryInput.value = mfeRegistryConfig.query;
          const scheduleSearchReload = () => {
            if (mfeSearchDebounceHandle !== null) {
              window.clearTimeout(mfeSearchDebounceHandle);
            }
            mfeSearchDebounceHandle = window.setTimeout(() => {
              void loadMfeCatalog(true);
            }, 300);
          };
          queryInput.addEventListener("input", () => {
            setConfigValue("query", queryInput.value);
            persistRegistryFilters();
            scheduleSearchReload();
          });
        }

        if (channelSelect) {
          for (const option of MODULE_CHANNELS) {
            channelSelect.append(
              createElement("option", (node) => {
                node.value = option;
                node.textContent = option;
                node.selected = option === mfeRegistryConfig.channel;
              }),
            );
          }
          channelSelect.addEventListener("change", () => {
            const nextChannel = channelSelect.value;
            if (isRegistryChannel(nextChannel)) {
              setConfigValue("channel", nextChannel);
              persistRegistryFilters();
            }
            void loadMfeCatalog(true);
          });
        }

        if (pageSizeSelect) {
          for (const option of MFE_MODULE_PAGE_SIZE_OPTIONS) {
            pageSizeSelect.append(
              createElement("option", (node) => {
                node.value = String(option);
                node.textContent = String(option);
                node.selected = option === modulePageSize;
              }),
            );
          }
          pageSizeSelect.addEventListener("change", () => {
            mfeRegistryConfig = {
              ...mfeRegistryConfig,
              pageSize: normalizePageSize(
                pageSizeSelect.value,
                MFE_MODULE_PAGE_SIZE_OPTIONS,
                DEFAULT_MFE_MODULE_PAGE_SIZE,
              ),
              offset: 0,
            };
            persistRegistryFilters();
            void loadMfeCatalog(true);
          });
        }

        if (refreshButton) {
          refreshButton.addEventListener("click", () => {
            void loadMfeCatalog(true);
          });
        }
      }),

      createElement("article", (listPanel) => {
        const isInlineDetailMode = Boolean(selectedModuleKey && !isMobileDetailView);
        const isDetailMode = Boolean(selectedModuleKey);
        listPanel.className = `record-card module-browser-list${isDetailMode ? " module-browser-list--details-open" : ""}`;
        listPanel.append(
          createElement("div", (listHeader) => {
            listHeader.className = "section-title-wrap";
            listHeader.append(
              createElement("h3", (h3) => {
                h3.textContent = "Modules";
              }),
              createElement("span", (meta) => {
                meta.className = "section-muted";
                meta.textContent = mfeListLoading
                  ? "Loading module list..."
                  : `${formatPaginationRange(moduleOffset, state.mfeCatalog.length, moduleTotal, "module(s)")} · page ${Math.min(modulePage, modulePageCount)} of ${modulePageCount}`;
              }),
            );
          }),
        );

        const list = createElement("div", (container) => {
          container.className = "module-browser-list__items";
          if (sortedMfeCatalog.length === 0) {
            if (mfeListLoading) {
              container.append(createLoadingIndicator("Loading modules from registry..."));
              return;
            }
            container.append(
              createElement("p", (p) => {
                p.className = "section-muted";
                p.textContent = isBusy()
                  ? "Loading modules..."
                  : "No modules loaded. Adjust your search and reload.";
              }),
            );
            return;
          }

          for (const module of sortedMfeCatalog) {
            const isSelected = module.module_key === selectedModuleKey;
            const moduleDetails = isSelected ? selectedDetails : null;
            const detailsLoaded = Boolean(moduleDetails);
            container.append(
              createElement("article", (entryCard) => {
                entryCard.className = `record-card${isSelected ? " module-card--active" : ""}`;
                entryCard.append(
                  createElement("header", (header) => {
                    header.className = "record-card__top";
                    header.append(
                      createElement("h4", (h4) => {
                        h4.textContent = module.module_key;
                      }),
                      createElement("span", (chip) => {
                        chip.className = "chip";
                        chip.textContent = `${module.versions_total} versions`;
                      }),
                    );
                  }),
                  createElement("div", (meta) => {
                    meta.className = "record-meta";
                    meta.append(
                      createElement("p", (p) => {
                        p.textContent = `Provider: ${module.provider || "-"} · Component: ${module.component_type || "-"}`;
                      }),
                      createElement("p", (p) => {
                        const preview = module.latest_version_preview || "not available";
                        const prod = module.latest_version_prod || "not available";
                        p.textContent = `Preview: ${preview} · Prod: ${prod}`;
                      }),
                      createElement("p", (p) => {
                        p.textContent = `Updated ${formatStamp(module.updated_at)}`;
                      }),
                    );
                  }),
                    createElement("div", (actions) => {
                  actions.className = "inline-actions module-actions";
                    actions.append(
                      createElement("button", (button) => {
                        button.type = "button";
                        if (isMfeModuleDetailsLoading(module.module_key)) {
                          button.disabled = true;
                          button.textContent = "Loading details...";
                        } else {
                          button.textContent = detailsLoaded ? "Hide details" : "View details";
                        }
                        button.addEventListener("click", () => {
                          if (detailsLoaded) {
                            clearSelectedMfeModule();
                            return;
                          }
                          if (isMfeModuleDetailsLoading(module.module_key)) {
                            return;
                          }
                          setConfigValue("selectedModuleKey", module.module_key);
                          persistRegistryFilters();
                          void loadMfeDetails(module.module_key, true);
                        });
                      }),
                    );
                  }),
                );

                if (isSelected && isInlineDetailMode) {
                  if (moduleDetails) {
                    entryCard.append(
                      createElement("div", (summary) => {
                        summary.className = "record-meta";
                        summary.append(
                          createElement("p", (p) => {
                            p.textContent = `Provider: ${moduleDetails.module.provider || "-"}`;
                          }),
                          createElement("p", (p) => {
                            p.textContent = `Component: ${moduleDetails.module.component_type || "-"}`;
                          }),
                          createElement("p", (p) => {
                            p.textContent = `Latest preview: ${moduleDetails.module.latest_version_preview || "-"}`;
                          }),
                          createElement("p", (p) => {
                            p.textContent = `Latest prod: ${moduleDetails.module.latest_version_prod || "-"}`;
                          }),
                          createElement("p", (p) => {
                            p.textContent = `Updated: ${formatStamp(moduleDetails.module.updated_at)}`;
                          }),
                          createElement("p", (p) => {
                            p.textContent = `Versions in history: ${formatPaginationRange(
                              moduleDetails.versions_offset,
                              moduleDetails.versions.length,
                              moduleDetails.versions_total,
                              "version(s)",
                            )}`;
                          }),
                        );
                      }),
                      createElement("div", (versions) => {
                        versions.className = "record-meta";
                        for (const version of moduleDetails.versions) {
                          versions.append(
                            createVersionCard(version, moduleDetails.module.latest_version_prod),
                          );
                        }
                        if (moduleDetails.versions.length === 0) {
                          versions.append(
                            createElement("p", (p) => {
                              p.className = "section-muted";
                              p.textContent = "No versions recorded for this module.";
                            }),
                          );
                        }
                      }),
                      createVersionPaginationControls(moduleDetails),
                    );
                  } else {
                    if (selectedModuleDetailsLoading && isSelected) {
                      entryCard.append(createLoadingIndicator("Loading module details..."));
                    } else {
                      entryCard.append(
                        createElement("p", (p) => {
                          p.className = "section-muted";
                          p.textContent = "Select this module again to refresh details.";
                        }),
                      );
                    }
                  }
                }
              }),
            );
          }
        });
        listPanel.append(list, createModulePaginationControls());
      }),
    );

    if (selectedModuleKey && isMobileDetailView) {
      sectionRoot.append(createMobileDetailsDialog(selectedModule, selectedDetails));
    }
  });

  return section;

  function createModulePaginationControls(): HTMLElement {
    const canPageBack = moduleOffset > 0 && !mfeListLoading;
    const canPageForward = moduleOffset + state.mfeCatalog.length < moduleTotal && !mfeListLoading;
    return createElement("div", (controls) => {
      controls.className = "pagination-bar module-pagination";
      controls.append(
        createElement("span", (summary) => {
          summary.className = "section-muted";
          summary.textContent = formatPaginationRange(moduleOffset, state.mfeCatalog.length, moduleTotal, "module(s)");
        }),
        createElement("div", (actions) => {
          actions.className = "inline-actions pagination-actions";
          actions.append(
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.disabled = !canPageBack;
              button.textContent = "Previous";
              button.addEventListener("click", () => {
                mfeRegistryConfig = {
                  ...mfeRegistryConfig,
                  offset: Math.max(0, moduleOffset - modulePageSize),
                };
                persistRegistryFilters();
                void loadMfeCatalog(true);
              });
            }),
            createElement("span", (pageLabel) => {
              pageLabel.className = "section-muted pagination-page-label";
              pageLabel.textContent = `Page ${Math.min(modulePage, modulePageCount)} of ${modulePageCount}`;
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.disabled = !canPageForward;
              button.textContent = "Next";
              button.addEventListener("click", () => {
                mfeRegistryConfig = {
                  ...mfeRegistryConfig,
                  offset: Math.min(maxOffsetForTotal(moduleTotal, modulePageSize), moduleOffset + modulePageSize),
                };
                persistRegistryFilters();
                void loadMfeCatalog(true);
              });
            }),
          );
        }),
      );
    });
  }

  function createVersionPaginationControls(details: RegistryModuleDetails): HTMLElement {
    const versionLimit = normalizePageSize(
      details.versions_limit || mfeRegistryConfig.versionPageSize,
      MFE_VERSION_PAGE_SIZE_OPTIONS,
      DEFAULT_MFE_VERSION_PAGE_SIZE,
    );
    const versionOffset = normalizeOffsetValue(details.versions_offset);
    const versionTotal = Math.max(details.versions_total, versionOffset + details.versions.length);
    const versionPageCount = Math.max(1, Math.ceil(versionTotal / versionLimit));
    const versionPage = Math.floor(versionOffset / versionLimit) + 1;
    const canPageBack = versionOffset > 0 && !mfeDetailsLoading;
    const canPageForward = versionOffset + details.versions.length < versionTotal && !mfeDetailsLoading;

    return createElement("div", (controls) => {
      controls.className = "pagination-bar version-pagination";
      controls.append(
        createElement("span", (summary) => {
          summary.className = "section-muted";
          summary.textContent = formatPaginationRange(
            versionOffset,
            details.versions.length,
            versionTotal,
            "version(s)",
          );
        }),
        createElement("div", (actions) => {
          actions.className = "inline-actions pagination-actions";
          actions.append(
            createElement("label", (label) => {
              label.className = "pagination-size-label";
              label.textContent = "Page size";
              label.append(
                createElement("select", (select) => {
                  select.name = "version_page_size";
                  select.disabled = mfeDetailsLoading;
                  for (const option of MFE_VERSION_PAGE_SIZE_OPTIONS) {
                    select.append(
                      createElement("option", (node) => {
                        node.value = String(option);
                        node.textContent = String(option);
                        node.selected = option === versionLimit;
                      }),
                    );
                  }
                  select.addEventListener("change", () => {
                    mfeRegistryConfig = {
                      ...mfeRegistryConfig,
                      versionPageSize: normalizePageSize(
                        select.value,
                        MFE_VERSION_PAGE_SIZE_OPTIONS,
                        DEFAULT_MFE_VERSION_PAGE_SIZE,
                      ),
                      versionOffset: 0,
                    };
                    persistRegistryFilters();
                    void loadMfeDetails(details.module.module_key, true);
                  });
                }),
              );
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.disabled = !canPageBack;
              button.textContent = "Previous";
              button.addEventListener("click", () => {
                mfeRegistryConfig = {
                  ...mfeRegistryConfig,
                  versionOffset: Math.max(0, versionOffset - versionLimit),
                };
                persistRegistryFilters();
                void loadMfeDetails(details.module.module_key, true);
              });
            }),
            createElement("span", (pageLabel) => {
              pageLabel.className = "section-muted pagination-page-label";
              pageLabel.textContent = `Page ${Math.min(versionPage, versionPageCount)} of ${versionPageCount}`;
            }),
            createElement("button", (button) => {
              button.type = "button";
              button.className = "secondary";
              button.disabled = !canPageForward;
              button.textContent = "Next";
              button.addEventListener("click", () => {
                mfeRegistryConfig = {
                  ...mfeRegistryConfig,
                  versionOffset: Math.min(maxOffsetForTotal(versionTotal, versionLimit), versionOffset + versionLimit),
                };
                persistRegistryFilters();
                void loadMfeDetails(details.module.module_key, true);
              });
            }),
          );
        }),
      );
    });
  }

  function createMobileDetailsDialog(
    module: RegistryModuleSummary | null,
    details: RegistryModuleDetails | null,
  ): HTMLElement {
    return createElement("div", (backdrop) => {
      backdrop.className = "module-detail-backdrop";
      backdrop.addEventListener("click", (event) => {
        if (event.target !== backdrop) {
          return;
        }
        clearSelectedMfeModule();
      });

      backdrop.append(
        createElement("section", (dialog) => {
          dialog.className = "module-detail-dialog";
          dialog.append(
            createElement("div", (header) => {
              header.className = "module-detail-dialog__header";
              header.append(
                createElement("h3", (title) => {
                  title.className = "module-detail-dialog__title";
                  title.textContent = module?.module_key || selectedModuleKey || "Module details";
                }),
                createElement("button", (button) => {
                  button.type = "button";
                  button.className = "secondary module-detail-dialog__close";
                  button.textContent = "Close";
                  button.addEventListener("click", () => {
                    clearSelectedMfeModule();
                  });
                }),
              );
            }),
            createElement("div", (body) => {
              body.className = "module-detail-dialog__body";
              if (!details && selectedModuleDetailsLoading && selectedModuleKey) {
                body.append(createLoadingIndicator("Loading module details..."));
                return;
              }
              if (!details) {
                body.append(
                  createElement("p", (p) => {
                    p.className = "section-muted";
                    p.textContent = "Loading module details...";
                  }),
                );
                return;
              }

              const activeSummary = details.module;
              body.append(
                createElement("div", (summary) => {
                  summary.className = "record-meta";
                  summary.append(
                    createElement("p", (p) => {
                      p.textContent = `Provider: ${activeSummary.provider || "-"}`;
                    }),
                    createElement("p", (p) => {
                      p.textContent = `Component: ${activeSummary.component_type || "-"}`;
                    }),
                    createElement("p", (p) => {
                      p.textContent = `Latest preview: ${activeSummary.latest_version_preview || "-"}`;
                    }),
                    createElement("p", (p) => {
                      p.textContent = `Latest prod: ${activeSummary.latest_version_prod || "-"}`;
                    }),
                  );
                }),
                createElement("h4", (versionsHeader) => {
                  versionsHeader.textContent = "Versions";
                }),
                createElement("p", (versionsMeta) => {
                  versionsMeta.className = "section-muted";
                  versionsMeta.textContent = formatPaginationRange(
                    details.versions_offset,
                    details.versions.length,
                    details.versions_total,
                    "version(s)",
                  );
                }),
              );

              if (details.versions.length === 0) {
                body.append(
                  createElement("p", (p) => {
                    p.className = "section-muted";
                    p.textContent = "No versions recorded for this module.";
                  }),
                );
                return;
              }

              body.append(
                createElement("div", (versionList) => {
                  versionList.className = "module-detail-dialog__versions";
                  for (const version of details.versions) {
                    versionList.append(createVersionCard(version, activeSummary.latest_version_prod));
                  }
                }),
                createVersionPaginationControls(details),
              );
            }),
          );
        }),
      );
    });
  }

  function createVersionCard(version: RegistryModuleVersion, latestProdVersion: string | null): HTMLElement {
    const source = version.channel;
    const canPublishToProd =
      source === "preview" &&
      Boolean(version.module_key) &&
      version.module_version !== (latestProdVersion ?? "");

    return createElement("div", (card) => {
      card.className = "record-card";
      card.style.padding = "0.55rem";
      const header = createElement("div", (header) => {
        header.className = "record-card__top";
        header.append(
          createElement("h4", (h4) => {
            h4.textContent = `${version.module_version} (${version.channel})`;
          }),
          createElement("span", (chip) => {
            chip.className = "chip";
            chip.textContent = source;
          })
        );
      });

      const meta = createElement("div", (meta) => {
        meta.className = "record-meta";
        meta.append(
          createElement("p", (p) => {
            p.className = "section-muted";
            p.textContent = `Published ${formatStamp(version.published_at || version.updated_at)}`;
          }),
          createElement("p", (p) => {
            const bundle = toRefUrl(version.definition_ref) || version.bundle_url;
            const manifest = version.manifest_url;
            p.className = "section-muted";
            p.textContent = `Bundle: ${bundle || "-"} • Manifest: ${manifest || "-"}`;
          })
        );
      });

      const actions = createElement("div", (actions) => {
        actions.className = "inline-actions version-actions";
      });

      if (canPublishToProd) {
        actions.append(
          createElement("button", (button) => {
            button.type = "button";
            button.className = "secondary publish-button";
            button.textContent = "Publish to prod";
            button.addEventListener("click", () => {
              openPublishToProdDialog({
                moduleKey: version.module_key,
                moduleVersion: version.module_version,
                sourceChannel: source,
                targetChannel: "prod",
              });
            });
          })
        );
      }

      card.append(header, meta, actions);
    });
  }
}

function createContent(): HTMLElement {
  let content: HTMLElement;
  switch (state.activeView) {
    case "system-status":
      content = createSystemStatusPage();
      break;
    case "runtime-status":
      content = createRuntimeStatusPage();
      break;
    case "billing":
      content = createCloudBillingPage();
      break;
    case "auth-gateways":
      content = createAuthGatewayPage();
      break;
    case "mfe-management":
      content = createMfeManagementPage();
      break;
    case "organization":
      content = createPlatformOrganizationPage();
      break;
    case "deployments":
      content = createPlatformManagementPage();
      break;
    case "notifications":
      content = createPlatformNotificationsPage();
      break;
    case "templates":
      content = createPlatformNotificationTemplatesPage();
      break;
    case "sync-lab":
      content = createSyncLabPage();
      break;
    case "operations-lab":
      content = createOperationsLabPage();
      break;
    case "realtime-lab":
      content = createRealtimeLabPage();
      break;
    case "preferences":
      content = createPreferencesPage();
      break;
    case "overview":
      content = createOverviewPage();
      break;
    default:
      content = createOverviewPage();
      break;
  }
  content.dataset.mfePageRoot = state.activeView;
  if (content.firstElementChild instanceof HTMLElement) {
    content.firstElementChild.classList.add("mfe-top-right-safe-zone");
  }
  return content;
}

function createPublishToProdDialog(): HTMLElement | null {
  if (!publishToProdDialog) {
    return null;
  }

  const {
    moduleKey,
    moduleVersion,
    sourceChannel,
    targetChannel,
  } = publishToProdDialog;

  const messageId = "publish-to-prod-description";

  return createElement("div", (backdrop) => {
    backdrop.className = "publish-modal-backdrop";
    backdrop.addEventListener("click", (event) => {
      if (event.target !== backdrop || publishToProdSubmitting) {
        return;
      }
      closePublishToProdDialog();
    });

    backdrop.append(
      createElement("section", (dialog) => {
        dialog.className = "publish-modal";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");
        dialog.setAttribute("aria-labelledby", "publish-to-prod-title");
        dialog.setAttribute("aria-describedby", messageId);
        dialog.append(
          createElement("h3", (heading) => {
            heading.className = "publish-modal__title";
            heading.id = "publish-to-prod-title";
            heading.textContent = "Publish module to production";
          }),
          createElement("p", (message) => {
            message.className = "publish-modal__text";
            message.id = messageId;
            message.textContent = `Confirm promoting ${moduleKey}@${moduleVersion} from ${sourceChannel} to ${targetChannel}.`;
          }),
          createElement("p", (warning) => {
            warning.className = "publish-modal__warning";
            warning.textContent = "The selected production version will be updated immediately.";
          }),
          createElement("div", (actions) => {
            actions.className = "publish-modal__actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.textContent = "Cancel";
                button.disabled = publishToProdSubmitting;
                button.addEventListener("click", () => {
                  closePublishToProdDialog();
                });
              }),
              createElement("button", (button) => {
                button.type = "button";
                button.className = "publish-modal__confirm";
                button.textContent = publishToProdSubmitting ? "Publishing..." : "Publish to prod";
                button.disabled = publishToProdSubmitting;
                button.addEventListener("click", () => {
                  void confirmPublishToProdDialog();
                });
              }),
            );
          }),
        );
      }),
    );
  });
}

function createPlatformAppConfirmationDialog(): HTMLElement | null {
  if (!platformAppConfirmationDialog) {
    return null;
  }

  const app = getPlatformAppById(platformAppConfirmationDialog.appId);
  if (!app) {
    return null;
  }

  const action = platformAppConfirmationDialog.action;
  const appLabel = `${app.keycloak_realm}/${app.app_key}`;
  const operation = action === "cancel"
    ? platformAppOperations.find((entry) => entry.id === platformAppConfirmationDialog?.operationId) ?? null
    : null;
  const willDestroyResources = action === "delete" && !canDeletePlatformAppRecord(app);
  const messageId = "platform-app-confirmation-description";
  const titleId = "platform-app-confirmation-title";
  const title = action === "update"
    ? "Confirm app update"
    : action === "cancel"
      ? "Cancel active update"
      : "Confirm app deletion";
  const message = action === "update"
    ? `Confirm queueing a deployment update for ${appLabel}.`
    : action === "cancel"
      ? `Confirm canceling ${operation?.operation_type || "the active operation"} ${operation?.id || ""} for ${appLabel}.`
    : `Confirm deleting ${appLabel}.`;
  const warning = action === "update"
    ? "This will run the deployment workflow and update managed production and preview resources for this app."
    : action === "cancel"
      ? "This immediately releases the deployment lock. The runner will stop between stages, cancel an active Terraform Cloud run, or terminate a local Terraform command. Review the app and infrastructure state before starting the replacement update."
    : willDestroyResources
      ? "This will destroy only this app's managed production and preview resources first. After a successful destroy it removes the app-owned auth registrations, Keycloak redirect configuration, Directus cache flows, operation records, and app record. Pages and private page blocks are removed only when this is the final deployment for the logical app; shared CMS resources are preserved."
      : "This removes only the app-owned auth registrations, Keycloak redirect configuration, Directus cache flows, operation records, and app record. Pages and private page blocks are removed only when this is the final deployment for the logical app; shared CMS resources are preserved.";
  const confirmText = action === "update" ? "Update app" : action === "cancel" ? "Cancel update" : "Delete app";
  let deleteConfirmationButton: HTMLButtonElement | null = null;
  const deleteConfirmationField = action === "delete"
    ? createElement("label", (label) => {
      label.className = "field";
      label.append(
        createElement("span", (caption) => {
          caption.textContent = `Type ${appLabel} to confirm the exact deletion target.`;
        }),
        createElement("input", (input) => {
          input.type = "text";
          input.autocomplete = "off";
          input.spellcheck = false;
          input.placeholder = appLabel;
          input.addEventListener("input", () => {
            if (deleteConfirmationButton) {
              deleteConfirmationButton.disabled = Boolean(platformOperationInFlightKey) || input.value.trim() !== appLabel;
            }
          });
        }),
      );
    })
    : null;

  return createElement("div", (backdrop) => {
    backdrop.className = "publish-modal-backdrop";
    backdrop.addEventListener("click", (event) => {
      if (event.target !== backdrop || platformOperationInFlightKey) {
        return;
      }
      closePlatformAppConfirmationDialog();
    });

    backdrop.append(
      createElement("section", (dialog) => {
        dialog.className = "publish-modal";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");
        dialog.setAttribute("aria-labelledby", titleId);
        dialog.setAttribute("aria-describedby", messageId);
        dialog.append(
          createElement("h3", (heading) => {
            heading.className = "publish-modal__title";
            heading.id = titleId;
            heading.textContent = title;
          }),
          createElement("p", (paragraph) => {
            paragraph.className = "publish-modal__text";
            paragraph.id = messageId;
            paragraph.textContent = message;
          }),
          createElement("p", (paragraph) => {
            paragraph.className = "publish-modal__warning";
            paragraph.textContent = warning;
          }),
          ...(deleteConfirmationField ? [deleteConfirmationField] : []),
          createElement("div", (actions) => {
            actions.className = "publish-modal__actions";
            actions.append(
              createElement("button", (button) => {
                button.type = "button";
                button.className = "secondary";
                button.disabled = Boolean(platformOperationInFlightKey);
                button.textContent = "Cancel";
                button.addEventListener("click", closePlatformAppConfirmationDialog);
              }),
              createElement("button", (button) => {
                deleteConfirmationButton = action === "delete" ? button : null;
                button.type = "button";
                button.className = action === "delete" || action === "cancel" ? "danger" : "publish-modal__confirm";
                button.disabled = Boolean(platformOperationInFlightKey) || action === "delete";
                button.textContent = confirmText;
                button.addEventListener("click", () => {
                  void confirmPlatformAppConfirmationDialog();
                });
              }),
            );
          }),
        );
      }),
    );
  });
}

function createPlatformDeploySecretsDialog(): HTMLElement | null {
  if (!platformDeploySecretsDialogOpen) {
    return null;
  }

  const messageId = "platform-deploy-secrets-description";
  const closeDialog = () => {
    if (platformDeploySecretsLoading || platformDeploySecretsSaving) {
      return;
    }
    platformDeploySecretsDialogOpen = false;
    platformDeploySecretsDraft = emptyPlatformDeploySecretsDraft();
    platformDeploySecretsConfiguredKeys = new Set<string>();
    platformDeploySecretsFeedback = null;
    render();
  };

  return createElement("div", (backdrop) => {
    backdrop.className = "publish-modal-backdrop platform-secrets-modal-backdrop";
    backdrop.addEventListener("click", (event) => {
      if (event.target !== backdrop) {
        return;
      }
      closeDialog();
    });

    backdrop.append(
      createElement("section", (dialog) => {
        dialog.className = "publish-modal platform-secrets-modal";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");
        dialog.setAttribute("aria-labelledby", "platform-deploy-secrets-title");
        dialog.setAttribute("aria-describedby", messageId);
        dialog.append(
          createElement("h3", (heading) => {
            heading.className = "publish-modal__title";
            heading.id = "platform-deploy-secrets-title";
            heading.textContent = "Platform deploy secrets";
          }),
          createElement("p", (message) => {
            message.className = "publish-modal__text";
            message.id = messageId;
            message.textContent = "Save the Terraform Cloud, Cloudflare, and GitHub source credentials used by platform deployments. Auth gateway admin access uses the existing internal Vault token.";
          }),
          createElement("form", (form) => {
            form.className = "platform-secrets-form";
            form.setAttribute("autocomplete", "off");
            form.noValidate = true;
            form.setAttribute("novalidate", "novalidate");
            const appendSecretField = (
              grid: HTMLElement,
              field: (typeof PLATFORM_DEPLOY_SECRET_FIELDS)[number],
            ) => {
              grid.append(
                createElement("label", (label) => {
                  label.textContent = field.label;
                  label.append(
                    field.control === "textarea"
                      ? createElement("textarea", (textarea) => {
                          textarea.name = field.name;
                          textarea.required = !(
                            field.name === "github_app_private_key"
                            && platformDeploySecretsConfiguredKeys.has("github_app_private_key")
                          );
                          textarea.autocomplete = "off";
                          textarea.value = platformDeploySecretsDraft[field.name] ?? "";
                          textarea.disabled = platformDeploySecretsLoading || platformDeploySecretsSaving;
                          textarea.rows = field.rows ?? 5;
                          textarea.placeholder = field.name === "github_app_private_key"
                            && platformDeploySecretsConfiguredKeys.has("github_app_private_key")
                            ? "Private key is configured. Paste a new key to replace it."
                            : field.placeholder ?? "";
                          textarea.addEventListener("input", () => {
                            platformDeploySecretsDraft = {
                              ...platformDeploySecretsDraft,
                              [field.name]: textarea.value,
                            };
                          });
                        })
                      : createElement("input", (input) => {
                          input.name = field.name;
                          input.type = field.type ?? "text";
                          input.required = true;
                          input.autocomplete = "off";
                          input.value = platformDeploySecretsDraft[field.name] ?? "";
                          input.disabled = platformDeploySecretsLoading || platformDeploySecretsSaving;
                          if (field.placeholder) {
                            input.placeholder = field.placeholder;
                          }
                          input.addEventListener("input", () => {
                            platformDeploySecretsDraft = {
                              ...platformDeploySecretsDraft,
                              [field.name]: input.value,
                            };
                          });
                        }),
                  );
                }),
              );
            };
            const handleSave = (event: Event) => {
              event.preventDefault();
              void savePlatformDeploySecretsFromForm(form);
            };
            form.append(
              createElement("div", (grid) => {
                grid.className = "grid-two";
                for (const field of PLATFORM_DEPLOY_SECRET_FIELDS) {
                  appendSecretField(grid, field);
                }
              }),
              createElement("label", (label) => {
                label.textContent = "GitHub source authentication";
                label.append(
                  createElement("select", (select) => {
                    select.name = "github_auth_mode";
                    select.required = true;
                    select.disabled = platformDeploySecretsLoading || platformDeploySecretsSaving;
                    select.append(
                      createElement("option", (option) => {
                        option.value = "token";
                        option.textContent = "Source token";
                      }),
                      createElement("option", (option) => {
                        option.value = "github_app";
                        option.textContent = "GitHub App";
                      }),
                    );
                    select.value = platformDeploySecretsDraft.github_auth_mode;
                    select.addEventListener("change", () => {
                      platformDeploySecretsDraft = {
                        ...platformDeploySecretsDraft,
                        github_auth_mode: select.value === "github_app" ? "github_app" : "token",
                      };
                      render();
                    });
                  }),
                );
              }),
              createElement("div", (grid) => {
                grid.className = "grid-two";
                const githubFields = platformDeploySecretsDraft.github_auth_mode === "github_app"
                  ? PLATFORM_DEPLOY_GITHUB_APP_SECRET_FIELDS
                  : PLATFORM_DEPLOY_GITHUB_TOKEN_SECRET_FIELDS;
                for (const field of githubFields) {
                  appendSecretField(grid, field);
                }
              }),
              platformDeploySecretsDraft.github_auth_mode === "github_app"
                && platformDeploySecretsConfiguredKeys.has("github_app_private_key")
                ? createElement("p", (note) => {
                    note.className = "publish-modal__text platform-secrets-form__note";
                    note.textContent = "A GitHub App private key is already configured. Leave the field blank to keep it.";
                  })
                : document.createTextNode(""),
              createElement("p", (warning) => {
                warning.className = "publish-modal__warning";
                warning.textContent = "Values are written to Vault only. Existing platform service token data is preserved.";
              }),
              createElement("p", (feedback) => {
                feedback.dataset.platformSecretsFeedback = "true";
                feedback.className = platformDeploySecretsFeedback
                  ? `platform-secrets-form__status platform-secrets-form__status--${platformDeploySecretsFeedback.tone}`
                  : "platform-secrets-form__status";
                feedback.textContent = platformDeploySecretsFeedback?.message ?? "";
              }),
              createElement("div", (actions) => {
                actions.className = "publish-modal__actions";
                actions.append(
                  createElement("button", (button) => {
                    button.type = "button";
                    button.className = "secondary";
                    button.dataset.cancel = "true";
                    button.disabled = platformDeploySecretsLoading || platformDeploySecretsSaving;
                    button.textContent = platformDeploySecretsLoading
                      ? "Loading..."
                      : platformDeploySecretsSaving
                        ? "Saving..."
                        : "Cancel";
                    button.addEventListener("click", closeDialog);
                  }),
                  createElement("button", (button) => {
                    button.type = "button";
                    button.className = "publish-modal__confirm";
                    button.dataset.save = "true";
                    button.disabled = platformDeploySecretsLoading || platformDeploySecretsSaving;
                    button.textContent = platformDeploySecretsLoading
                      ? "Loading..."
                      : platformDeploySecretsSaving
                        ? "Saving..."
                        : "Save secrets";
                    button.addEventListener("click", handleSave);
                  }),
                );
              }),
            );
            form.addEventListener("submit", (event) => {
              event.preventDefault();
              void savePlatformDeploySecretsFromForm(form);
            });
          }),
        );
      }),
    );
  });
}

type MfeManagementScrollState = {
  activePageScrollTop: number;
  activePageScrollLeft: number;
  listScrollTop: number;
  organizationListScrollTop: number;
  organizationWorkspaceScrollTop: number;
  pageScrollTop: number;
  pageScrollLeft: number;
  detailDialogScrollTop: number;
  platformDetailsOpenState: Record<string, boolean>;
};

type MfeScrollGestureStart = {
  x: number;
  y: number;
};

type MfeFocusSnapshot = {
  selector: string;
  selectionEnd: number | null;
  selectionStart: number | null;
};

const INTERACTION_SCROLL_RESTORE_WINDOW_MS = 1_000;
const INTERACTION_SCROLL_CANCEL_THRESHOLD_PX = 14;
const INTERACTION_SCROLL_CONTROL_SELECTOR = [
  "a[href]",
  "button",
  "input",
  "select",
  "textarea",
  "summary",
  "[contenteditable='true']",
  "[role='button']",
  "[role='combobox']",
  "[role='listbox']",
  "[role='menu']",
  "[role='menuitem']",
  "[role='option']",
  "[role='tab']",
  "[role='switch']",
  "[role='checkbox']",
  "[role='radio']",
  "[tabindex]",
].join(",");
let pendingInteractionScrollState: MfeManagementScrollState | null = null;
let pendingInteractionScrollStateExpiresAt = 0;
let interactionScrollCaptureInstalled = false;
let interactionScrollGestureStart: MfeScrollGestureStart | null = null;
let renderScrollRestoreGeneration = 0;

function getMfeActiveElement(): Element | null {
  const root = appRoot?.getRootNode();
  let activeElement = root instanceof ShadowRoot ? root.activeElement : document.activeElement;
  while (activeElement instanceof HTMLElement && activeElement.shadowRoot?.activeElement) {
    activeElement = activeElement.shadowRoot.activeElement;
  }
  return activeElement;
}

function captureMfeFocusSnapshot(activeElement: Element | null): MfeFocusSnapshot | null {
  if (!(activeElement instanceof HTMLElement) || !appRoot?.contains(activeElement)) {
    return null;
  }
  const id = activeElement.id.trim();
  const name = activeElement.getAttribute("name")?.trim() ?? "";
  const selector = id
    ? `#${CSS.escape(id)}`
    : name
      ? `${activeElement.tagName.toLowerCase()}[name="${CSS.escape(name)}"]`
      : "";
  if (!selector) {
    return null;
  }
  const textControl = activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement;
  return {
    selector,
    selectionStart: textControl ? activeElement.selectionStart : null,
    selectionEnd: textControl ? activeElement.selectionEnd : null,
  };
}

function restoreMfeFocusSnapshot(snapshot: MfeFocusSnapshot | null): void {
  if (!snapshot || !appRoot) {
    return;
  }
  const target = appRoot.querySelector<HTMLElement>(snapshot.selector);
  if (!target || target === getMfeActiveElement()) {
    return;
  }
  target.focus({ preventScroll: true });
  if (
    (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)
    && snapshot.selectionStart !== null
    && snapshot.selectionEnd !== null
  ) {
    target.setSelectionRange(snapshot.selectionStart, snapshot.selectionEnd);
  }
}

function captureMfeManagementScrollState(): MfeManagementScrollState {
  const activePage = appRoot?.querySelector<HTMLElement>(
    ":scope > .app-shell > .page-content > [data-mfe-page-root]",
  );
  const list = appRoot?.querySelector<HTMLElement>(".module-browser-list__items");
  const organizationList = appRoot?.querySelector<HTMLElement>(".organization-app-list__items");
  const organizationWorkspace = appRoot?.querySelector<HTMLElement>(".organization-workspace-panel");
  const pageContent = appRoot?.querySelector<HTMLElement>(".page-content");
  const detailDialogBody = appRoot?.querySelector<HTMLElement>(".module-detail-dialog__body");
  const platformDetailsOpenState: Record<string, boolean> = {};
  appRoot?.querySelectorAll<HTMLDetailsElement>("details[data-platform-details-key]").forEach((details) => {
    const key = details.dataset.platformDetailsKey;
    if (key) {
      platformDetailsOpenState[key] = details.open;
    }
  });
  return {
    activePageScrollTop: activePage?.scrollTop ?? 0,
    activePageScrollLeft: activePage?.scrollLeft ?? 0,
    listScrollTop: list?.scrollTop ?? 0,
    organizationListScrollTop: organizationList?.scrollTop ?? 0,
    organizationWorkspaceScrollTop: organizationWorkspace?.scrollTop ?? 0,
    pageScrollTop: pageContent?.scrollTop ?? 0,
    pageScrollLeft: pageContent?.scrollLeft ?? 0,
    detailDialogScrollTop: detailDialogBody?.scrollTop ?? 0,
    platformDetailsOpenState,
  };
}

function isElementInsideMfeSurface(element: Element | null): boolean {
  if (!element) {
    return false;
  }
  const touchNavigation = document.getElementById(TOUCH_NAV_PORTAL_ID);
  return Boolean(
    (appRoot && (element === appRoot || appRoot.contains(element))) ||
    (touchNavigation && (element === touchNavigation || touchNavigation.contains(element))),
  );
}

function getEventElementTarget(event: Event): Element | null {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  for (const entry of path) {
    if (entry instanceof Element) {
      return entry;
    }
  }
  return event.target instanceof Element ? event.target : null;
}

function isMfeInteractionEvent(event: Event): boolean {
  return isElementInsideMfeSurface(getEventElementTarget(event));
}

function isMfeScrollPreservingInteractionEvent(event: Event): boolean {
  const target = getEventElementTarget(event);
  return Boolean(
    target
      && isElementInsideMfeSurface(target)
      && target.closest(INTERACTION_SCROLL_CONTROL_SELECTOR),
  );
}

function getMfeEventPoint(event: Event): { x: number; y: number } | null {
  if (typeof TouchEvent !== "undefined" && event instanceof TouchEvent) {
    const touch = event.touches[0] ?? event.changedTouches[0] ?? null;
    return touch ? { x: touch.clientX, y: touch.clientY } : null;
  }
  if (
    (typeof PointerEvent !== "undefined" && event instanceof PointerEvent)
    || event instanceof MouseEvent
  ) {
    return { x: event.clientX, y: event.clientY };
  }
  return null;
}

function rememberInteractionScrollGestureStart(event: Event): void {
  const point = getMfeEventPoint(event);
  if (!point) {
    interactionScrollGestureStart = null;
    return;
  }
  interactionScrollGestureStart = {
    ...point,
  };
}

function getInteractionScrollGestureDistance(event: Event): number {
  const point = getMfeEventPoint(event);
  if (!point || !interactionScrollGestureStart) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.hypot(point.x - interactionScrollGestureStart.x, point.y - interactionScrollGestureStart.y);
}

function cancelPendingInteractionScrollState(): void {
  pendingInteractionScrollState = null;
  pendingInteractionScrollStateExpiresAt = 0;
  interactionScrollGestureStart = null;
}

function cancelScheduledRenderScrollRestore(): void {
  renderScrollRestoreGeneration += 1;
}

function rememberPreInteractionScrollState(event?: Event): void {
  if (!appRoot) {
    return;
  }
  if (event && !isMfeInteractionEvent(event)) {
    return;
  }
  if (
    event?.type === "pointerdown"
    || event?.type === "mousedown"
    || event?.type === "touchstart"
  ) {
    cancelScheduledRenderScrollRestore();
    rememberInteractionScrollGestureStart(event);
  }
  if (event && !isMfeScrollPreservingInteractionEvent(event)) {
    cancelPendingInteractionScrollState();
    return;
  }
  pendingInteractionScrollState = captureMfeManagementScrollState();
  pendingInteractionScrollStateExpiresAt = Date.now() + INTERACTION_SCROLL_RESTORE_WINDOW_MS;
}

function getRenderScrollState(capturedState: MfeManagementScrollState): MfeManagementScrollState {
  const state = pendingInteractionScrollState && Date.now() <= pendingInteractionScrollStateExpiresAt
    ? pendingInteractionScrollState
    : capturedState;
  cancelPendingInteractionScrollState();
  return state;
}

const PRE_INTERACTION_SCROLL_EVENTS = [
  "pointerdown",
  "mousedown",
  "touchstart",
] as const;

const POST_INTERACTION_SCROLL_EVENTS = [
  "click",
  "input",
  "change",
  "keyup",
  "touchend",
] as const;

const CANCEL_INTERACTION_SCROLL_EVENTS = [
  "wheel",
  "touchmove",
  "pointermove",
  "keydown",
] as const;

function expirePendingInteractionScrollStateAfterEvent(event?: Event): void {
  if (event && !isMfeScrollPreservingInteractionEvent(event)) {
    return;
  }
  const pendingState = pendingInteractionScrollState;
  window.setTimeout(() => {
    if (pendingInteractionScrollState === pendingState) {
      cancelPendingInteractionScrollState();
    }
  }, 0);
}

function cancelPendingInteractionScrollOnUserScroll(event: Event): void {
  if (!isMfeInteractionEvent(event)) {
    return;
  }
  if (
    event.type !== "wheel"
      && event.type !== "keydown"
      && getInteractionScrollGestureDistance(event) < INTERACTION_SCROLL_CANCEL_THRESHOLD_PX
  ) {
    return;
  }
  cancelPendingInteractionScrollState();
  cancelScheduledRenderScrollRestore();
}

function installInteractionScrollCapture(): void {
  if (interactionScrollCaptureInstalled || typeof document === "undefined") {
    return;
  }
  interactionScrollCaptureInstalled = true;
  for (const eventName of PRE_INTERACTION_SCROLL_EVENTS) {
    document.addEventListener(eventName, rememberPreInteractionScrollState, {
      capture: true,
      passive: true,
    });
  }
  for (const eventName of POST_INTERACTION_SCROLL_EVENTS) {
    document.addEventListener(eventName, expirePendingInteractionScrollStateAfterEvent, {
      capture: true,
      passive: true,
    });
  }
  for (const eventName of CANCEL_INTERACTION_SCROLL_EVENTS) {
    document.addEventListener(eventName, cancelPendingInteractionScrollOnUserScroll, {
      capture: true,
      passive: true,
    });
  }
}

function uninstallInteractionScrollCapture(): void {
  if (!interactionScrollCaptureInstalled || typeof document === "undefined") {
    return;
  }
  for (const eventName of PRE_INTERACTION_SCROLL_EVENTS) {
    document.removeEventListener(eventName, rememberPreInteractionScrollState, {
      capture: true,
    });
  }
  for (const eventName of POST_INTERACTION_SCROLL_EVENTS) {
    document.removeEventListener(eventName, expirePendingInteractionScrollStateAfterEvent, {
      capture: true,
    });
  }
  for (const eventName of CANCEL_INTERACTION_SCROLL_EVENTS) {
    document.removeEventListener(eventName, cancelPendingInteractionScrollOnUserScroll, {
      capture: true,
    });
  }
  interactionScrollCaptureInstalled = false;
  cancelPendingInteractionScrollState();
  cancelScheduledRenderScrollRestore();
}

function restoreMfeManagementScrollState(state: MfeManagementScrollState): void {
  const activePage = appRoot?.querySelector<HTMLElement>(
    ":scope > .app-shell > .page-content > [data-mfe-page-root]",
  );
  const list = appRoot?.querySelector<HTMLElement>(".module-browser-list__items");
  const organizationList = appRoot?.querySelector<HTMLElement>(".organization-app-list__items");
  const organizationWorkspace = appRoot?.querySelector<HTMLElement>(".organization-workspace-panel");
  const pageContent = appRoot?.querySelector<HTMLElement>(".page-content");
  const detailDialogBody = appRoot?.querySelector<HTMLElement>(".module-detail-dialog__body");

  if (Number.isFinite(state.activePageScrollTop) && activePage) {
    activePage.scrollTop = Math.max(0, Math.floor(state.activePageScrollTop));
  }
  if (Number.isFinite(state.activePageScrollLeft) && activePage) {
    activePage.scrollLeft = Math.max(0, Math.floor(state.activePageScrollLeft));
  }
  if (Number.isFinite(state.listScrollTop) && list) {
    list.scrollTop = Math.max(0, Math.floor(state.listScrollTop));
  }
  if (Number.isFinite(state.organizationListScrollTop) && organizationList) {
    organizationList.scrollTop = Math.max(0, Math.floor(state.organizationListScrollTop));
  }
  if (Number.isFinite(state.organizationWorkspaceScrollTop) && organizationWorkspace) {
    organizationWorkspace.scrollTop = Math.max(0, Math.floor(state.organizationWorkspaceScrollTop));
  }
  if (Number.isFinite(state.pageScrollTop) && pageContent) {
    pageContent.scrollTop = Math.max(0, Math.floor(state.pageScrollTop));
  }
  if (Number.isFinite(state.pageScrollLeft) && pageContent) {
    pageContent.scrollLeft = Math.max(0, Math.floor(state.pageScrollLeft));
  }
  if (Number.isFinite(state.detailDialogScrollTop) && detailDialogBody) {
    detailDialogBody.scrollTop = Math.max(0, Math.floor(state.detailDialogScrollTop));
  }
  appRoot?.querySelectorAll<HTMLDetailsElement>("details[data-platform-details-key]").forEach((details) => {
    const key = details.dataset.platformDetailsKey;
    if (key && Object.prototype.hasOwnProperty.call(state.platformDetailsOpenState, key)) {
      details.open = state.platformDetailsOpenState[key];
    }
  });
}

function restoreMfeMutationState(
  state: MfeManagementScrollState,
  focusSnapshot: MfeFocusSnapshot | null,
): void {
  restoreMfeFocusSnapshot(focusSnapshot);
  restoreMfeManagementScrollState(state);
}

function scheduleMfeMutationStateRestore(
  state: MfeManagementScrollState,
  focusSnapshot: MfeFocusSnapshot | null,
): void {
  const restoreGeneration = ++renderScrollRestoreGeneration;
  const restoreIfCurrent = () => {
    if (restoreGeneration !== renderScrollRestoreGeneration) {
      return;
    }
    restoreMfeMutationState(state, focusSnapshot);
  };
  restoreIfCurrent();
  // Without a focused control there is nothing to repair on a later frame. A
  // delayed write here can overwrite scrolling that starts while data loads.
  if (!focusSnapshot) {
    return;
  }
  window.requestAnimationFrame(() => {
    restoreIfCurrent();
    window.requestAnimationFrame(restoreIfCurrent);
  });
}

function syncElementAttributes(target: Element, source: Element): void {
  for (const attribute of Array.from(target.attributes)) {
    if (!source.hasAttribute(attribute.name)) {
      target.removeAttribute(attribute.name);
    }
  }
  for (const attribute of Array.from(source.attributes)) {
    target.setAttribute(attribute.name, attribute.value);
  }
}

function replaceDirectChildrenWithoutCollapse(
  target: HTMLElement,
  source: HTMLElement,
  preservedChildren: Array<{ current: Node; next: Node }> = [],
): void {
  syncElementAttributes(target, source);
  const nextChildren = Array.from(source.childNodes);
  const preservedCurrentChildren = new Set(preservedChildren.map((entry) => entry.current));
  let cursor = target.firstChild;

  for (const nextChild of nextChildren) {
    const desiredChild = preservedChildren.find((entry) => entry.next === nextChild)?.current ?? nextChild;
    if (cursor === desiredChild) {
      cursor = cursor.nextSibling;
      continue;
    }
    if (preservedCurrentChildren.has(desiredChild)) {
      if (cursor) {
        target.insertBefore(desiredChild, cursor);
        cursor.remove();
        cursor = desiredChild.nextSibling;
      } else {
        target.append(desiredChild);
        cursor = null;
      }
      continue;
    }
    if (cursor && preservedCurrentChildren.has(cursor)) {
      target.insertBefore(desiredChild, cursor);
      continue;
    }
    if (cursor) {
      const replacedChild = cursor;
      cursor = cursor.nextSibling;
      replacedChild.replaceWith(desiredChild);
    } else {
      target.append(desiredChild);
    }
  }
  while (cursor) {
    const childToRemove = cursor;
    cursor = cursor.nextSibling;
    if (!preservedCurrentChildren.has(childToRemove)) {
      childToRemove.remove();
    }
  }
}

function syncNotificationTargetSelect(currentPanel: HTMLElement, nextPanel: HTMLElement, name: string): void {
  const currentSelect = currentPanel.querySelector<HTMLSelectElement>(`select[name="${CSS.escape(name)}"]`);
  const nextSelect = nextPanel.querySelector<HTMLSelectElement>(`select[name="${CSS.escape(name)}"]`);
  if (!currentSelect || !nextSelect) {
    return;
  }
  const nextValue = nextSelect.value;
  syncElementAttributes(currentSelect, nextSelect);
  syncNotificationSelectOptions(currentSelect, nextSelect);
  currentSelect.value = nextValue;
}

function getNotificationSelectOptionSignature(select: HTMLSelectElement): string {
  return Array.from(select.options)
    .map((option) => JSON.stringify({
      value: option.value,
      text: option.text,
      disabled: option.disabled,
      organizationId: option.dataset.organizationId || "",
    }))
    .join("|");
}

function syncNotificationSelectOptions(currentSelect: HTMLSelectElement, nextSelect: HTMLSelectElement): void {
  if (getNotificationSelectOptionSignature(currentSelect) !== getNotificationSelectOptionSignature(nextSelect)) {
    currentSelect.replaceChildren(...Array.from(nextSelect.childNodes));
  }
}

function syncNotificationTargetPanel(currentPanel: HTMLElement, nextPanel: HTMLElement): void {
  syncElementAttributes(currentPanel, nextPanel);
  const currentHeader = currentPanel.querySelector<HTMLElement>("[data-notification-target-header]");
  const nextHeader = nextPanel.querySelector<HTMLElement>("[data-notification-target-header]");
  if (currentHeader && nextHeader) {
    replaceDirectChildrenWithoutCollapse(currentHeader, nextHeader);
  }
  const currentStatus = currentPanel.querySelector<HTMLElement>("[data-notification-target-status]");
  const nextStatus = nextPanel.querySelector<HTMLElement>("[data-notification-target-status]");
  if (currentStatus && nextStatus) {
    syncElementAttributes(currentStatus, nextStatus);
    currentStatus.textContent = nextStatus.textContent;
  }
  syncNotificationTargetSelect(currentPanel, nextPanel, "notification_organization_id");
  syncNotificationTargetSelect(currentPanel, nextPanel, "notification_app_id");
  const currentMeta = currentPanel.querySelector<HTMLElement>("[data-notification-target-meta]");
  const nextMeta = nextPanel.querySelector<HTMLElement>("[data-notification-target-meta]");
  if (currentMeta && nextMeta) {
    syncElementAttributes(currentMeta, nextMeta);
    currentMeta.replaceChildren(...Array.from(nextMeta.childNodes));
  }
}

function syncNotificationFormControl(currentForm: HTMLFormElement, nextControl: Element): void {
  const name = nextControl.getAttribute("name")?.trim() ?? "";
  if (!name) {
    return;
  }
  const currentControl = currentForm.elements.namedItem(name);
  if (!(currentControl instanceof HTMLElement) || currentControl.tagName !== nextControl.tagName) {
    return;
  }
  syncElementAttributes(currentControl, nextControl);
  if (currentControl instanceof HTMLSelectElement && nextControl instanceof HTMLSelectElement) {
    const nextValue = nextControl.value;
    syncNotificationSelectOptions(currentControl, nextControl);
    currentControl.value = nextValue;
    return;
  }
  if (currentControl instanceof HTMLInputElement && nextControl instanceof HTMLInputElement) {
    currentControl.checked = nextControl.checked;
    currentControl.value = nextControl.value;
    return;
  }
  if (currentControl instanceof HTMLTextAreaElement && nextControl instanceof HTMLTextAreaElement) {
    currentControl.value = nextControl.value;
  }
}

function syncNotificationTestPanel(currentPanel: HTMLElement, nextPanel: HTMLElement): void {
  syncElementAttributes(currentPanel, nextPanel);
  const currentForm = currentPanel.querySelector<HTMLFormElement>("form");
  const nextForm = nextPanel.querySelector<HTMLFormElement>("form");
  if (!currentForm || !nextForm) {
    return;
  }
  for (const nextControl of Array.from(nextForm.querySelectorAll("select[name], input[name], textarea[name]"))) {
    syncNotificationFormControl(currentForm, nextControl);
  }
  const stateSelectors = [
    "[data-notification-target-type-control]",
    "[data-notification-target-current]",
    "[data-notification-target-lookup]",
    "[data-notification-target-email]",
    "[data-notification-template-panel]",
    "[data-notification-basic-content]",
    "[data-notification-presentation]",
  ];
  for (const selector of stateSelectors) {
    const currentElement = currentForm.querySelector<HTMLElement>(selector);
    const nextElement = nextForm.querySelector<HTMLElement>(selector);
    if (currentElement && nextElement) {
      currentElement.hidden = nextElement.hidden;
    }
  }
  const buttonSelectors = [
    "[data-notification-template-reload]",
    "[data-notification-subscription-search]",
    "[data-notification-test-refresh]",
    "[data-notification-presentation-preset]",
    "[data-notification-presentation-apply-json]",
    "[data-notification-presentation-clear]",
    'button[type="submit"]',
  ];
  for (const selector of buttonSelectors) {
    const currentButtons = Array.from(currentForm.querySelectorAll<HTMLButtonElement>(selector));
    const nextButtons = Array.from(nextForm.querySelectorAll<HTMLButtonElement>(selector));
    for (let index = 0; index < Math.min(currentButtons.length, nextButtons.length); index += 1) {
      currentButtons[index].disabled = nextButtons[index].disabled;
      currentButtons[index].textContent = nextButtons[index].textContent;
    }
  }
  const textSelectors = [
    "[data-notification-template-label]",
    "[data-notification-template-status]",
    "[data-notification-target-email-label]",
  ];
  for (const selector of textSelectors) {
    const currentElement = currentForm.querySelector<HTMLElement>(selector);
    const nextElement = nextForm.querySelector<HTMLElement>(selector);
    if (currentElement && nextElement) {
      currentElement.textContent = nextElement.textContent;
    }
  }
  replaceDirectChildrenWithoutCollapse(currentPanel, nextPanel, [{ current: currentForm, next: nextForm }]);
}

function syncSystemStatusPage(currentPage: HTMLElement, nextPage: HTMLElement): boolean {
  if (
    currentPage.dataset.systemStatusMode !== nextPage.dataset.systemStatusMode
    || currentPage.dataset.systemStatusSystemId !== nextPage.dataset.systemStatusSystemId
  ) {
    return false;
  }
  const currentRegions = new Map(
    Array.from(currentPage.querySelectorAll<HTMLElement>(":scope > [data-system-status-region]"))
      .map((region) => [region.dataset.systemStatusRegion ?? "", region]),
  );
  const preservedChildren: Array<{ current: Node; next: Node }> = [];
  for (const nextRegion of Array.from(nextPage.querySelectorAll<HTMLElement>(":scope > [data-system-status-region]"))) {
    const key = nextRegion.dataset.systemStatusRegion ?? "";
    const currentRegion = currentRegions.get(key);
    if (key && currentRegion && currentRegion.outerHTML === nextRegion.outerHTML) {
      preservedChildren.push({ current: currentRegion, next: nextRegion });
    }
  }
  replaceDirectChildrenWithoutCollapse(currentPage, nextPage, preservedChildren);
  return true;
}

type RenderedPageUpdateKind = "notification" | "system-status" | "replaced";

function updateRenderedPageContent(content: HTMLElement, nextPage: HTMLElement): RenderedPageUpdateKind {
  const currentPage = content.firstElementChild;
  if (
    currentPage instanceof HTMLElement
    && currentPage.classList.contains("system-status-page")
    && nextPage.classList.contains("system-status-page")
    && syncSystemStatusPage(currentPage, nextPage)
  ) {
    return "system-status";
  }
  if (
    currentPage instanceof HTMLElement
    && currentPage.classList.contains("platform-notifications-page")
    && nextPage.classList.contains("platform-notifications-page")
  ) {
    const currentTargetPanel = currentPage.querySelector<HTMLElement>(":scope > .platform-notifications-target");
    const nextTargetPanel = nextPage.querySelector<HTMLElement>(":scope > .platform-notifications-target");
    const preservedChildren: Array<{ current: Node; next: Node }> = [];
    if (currentTargetPanel && nextTargetPanel) {
      syncNotificationTargetPanel(currentTargetPanel, nextTargetPanel);
      preservedChildren.push({
        current: currentTargetPanel,
        next: nextTargetPanel,
      });
    }
    const currentTestPanel = currentPage.querySelector<HTMLElement>(":scope > .organization-notification-test");
    const nextTestPanel = nextPage.querySelector<HTMLElement>(":scope > .organization-notification-test");
    if (currentTestPanel && nextTestPanel) {
      syncNotificationTestPanel(currentTestPanel, nextTestPanel);
      preservedChildren.push({ current: currentTestPanel, next: nextTestPanel });
    }
    replaceDirectChildrenWithoutCollapse(currentPage, nextPage, preservedChildren);
    return "notification";
  }
  content.replaceChildren(nextPage);
  return "replaced";
}

function render(): void {
  if (!appRoot) {
    return;
  }
  const scrollState = getRenderScrollState(captureMfeManagementScrollState());
  const updatingPersistentPageInPlace = Boolean(
    appRoot.querySelector(
      ":scope > .app-shell > .page-content > :is(.platform-notifications-page, .system-status-page)",
    ),
  ) && (state.activeView === "notifications" || state.activeView === "system-status");
  const activeElement = getMfeActiveElement();
  const focusSnapshot = captureMfeFocusSnapshot(activeElement);
  if (
    !updatingPersistentPageInPlace
    && activeElement instanceof HTMLElement
    && appRoot.contains(activeElement)
  ) {
    activeElement.blur();
  }
  const hardwareDialogScrollTop = systemStatusHardwareDialogOpen ? captureSystemStatusHardwareDialogScrollTop() : 0;
  const existingShell = appRoot.querySelector<HTMLElement>(":scope > .app-shell");
  const navMode = getFunctionNavigationMode();
  if (navMode !== "desktop") {
    clearDesktopFunctionSelectorDismissCapture();
  }
  const touchNavigation = navMode === "touch"
    ? (document.getElementById(TOUCH_NAV_PORTAL_ID) as HTMLElement | null)
    : null;
  if (navMode === "touch" && touchNavigation) {
    syncTouchNavigationActiveState(touchNavigation);
  }
  let navigation: HTMLElement | null = null;
  let desktopNavigation: HTMLElement | null = null;
  if (navMode === "touch" && !touchNavigation) {
    navigation = createNav("touch");
  } else if (navMode === "desktop") {
    desktopNavigation = existingShell?.querySelector<HTMLElement>(
      ":scope > .app-topbar > .function-nav--desktop",
    ) ?? createNav("desktop");
    syncDesktopNavigationActiveState(desktopNavigation);
    navigation = desktopNavigation;
  }

  const existingPageContent = existingShell?.querySelector<HTMLElement>(":scope > .page-content") ?? null;
  const content = existingPageContent ?? createElement("main", (contentContainer) => {
    contentContainer.className = "page-content";
  });
  content.className = "page-content";
  const pageUpdateKind = updateRenderedPageContent(content, createContent());

  const topbar = existingShell?.querySelector<HTMLElement>(":scope > .app-topbar")
    ?? createElement("div", (topbarNode) => {
      topbarNode.className = "app-topbar";
    });
  if (navMode === "desktop" && desktopNavigation) {
    if (topbar.childElementCount !== 1 || topbar.firstElementChild !== desktopNavigation) {
      topbar.replaceChildren(desktopNavigation);
    }
  } else if (
    topbar.childElementCount !== 1
    || !topbar.firstElementChild?.classList.contains("app-topbar__spacer")
  ) {
    topbar.replaceChildren(
      createElement("span", (spacer) => {
        spacer.className = "app-topbar__spacer";
        spacer.setAttribute("aria-hidden", "true");
      }),
    );
  }

  const shell = existingShell ?? createElement("div", (shellNode) => {
    shellNode.className = "app-shell";
  });
  shell.insertBefore(topbar, shell.firstChild);
  shell.append(content);
  if (navMode === "touch") {
    shell.classList.add("app-shell--touch");
    shell.classList.remove("app-shell--desktop");
  } else {
    shell.classList.remove("app-shell--touch");
    shell.classList.add("app-shell--desktop");
  }
  const publishDialog = createPublishToProdDialog();
  const platformAppConfirmDialog = createPlatformAppConfirmationDialog();
  const platformDeploySecretsDialog = createPlatformDeploySecretsDialog();
  for (const child of Array.from(appRoot.children)) {
    if (child !== shell) {
      child.remove();
    }
  }
  if (!shell.isConnected) {
    appRoot.append(shell);
  }
  appRoot.append(
    ...[publishDialog, platformAppConfirmDialog, platformDeploySecretsDialog]
      .filter((dialog): dialog is HTMLElement => dialog !== null),
  );
  syncContractDirtyState();

  scheduleMfeMutationStateRestore(scrollState, focusSnapshot);
  if (systemStatusHardwareDialogOpen && pageUpdateKind !== "notification") {
    applySystemStatusHardwareDialogScrollTop(hardwareDialogScrollTop);
  }

  if (navMode === "touch") {
    if (!touchNavigation && navigation) {
      mountTouchNavigationPortal(navigation);
    }
    return;
  }
  removeTouchNavigationPortal();
}

function haveEquivalentModuleProps(current: unknown, next: unknown): boolean {
  if (Object.is(current, next)) {
    return true;
  }
  try {
    return JSON.stringify(current ?? null) === JSON.stringify(next ?? null);
  } catch {
    return false;
  }
}

export function mountInternalOperationsMfe(
  host: HTMLElement,
  rawProps: MfeManagerProps | Record<string, unknown> | null | undefined,
  contractRuntime: ShellRuntimeV1,
): InternalOperationsAppHandle {
  if (!(host instanceof HTMLElement)) {
    throw new Error("Invalid mount host");
  }
  assertRequiredContractCapabilities(contractRuntime);
  applyPreviewStyles();
  appRoot = host;
  activeContractRuntime = contractRuntime;
  activeMountRawProps = rawProps;
  installContractAuthBridge(contractRuntime);
  if (!appRoot.id) {
    appRoot.id = "app";
  }
  appRoot.style.height = "100%";
  appRoot.style.maxHeight = "100%";
  appRoot.style.minHeight = "100svh";
  appRoot.style.minHeight = "100dvh";
  appRoot.style.width = "100%";
  appRoot.style.minWidth = "100%";
  appRoot.style.maxWidth = "100%";
  appRoot.style.overflow = "hidden";
  appRoot.style.margin = "0";
  appRoot.style.padding = "0";
  installInteractionScrollCapture();

  contractRuntime.services.telemetry.event("mfe.internal.operations.mounted", {
    moduleKey: contractRuntime.module.moduleKey,
    instanceId: contractRuntime.module.instanceId,
    contractVersion: contractRuntime.contract.version,
  });

  installUserPreferencesOpenListener();
  window.addEventListener("focus", refreshPreferenceBrowserSubscriptionsFromLifecycle);
  window.addEventListener("online", refreshPreferenceBrowserSubscriptionsFromLifecycle);
  document.addEventListener("visibilitychange", handlePreferenceBrowserSubscriptionsVisibilityChange);

  setModuleRegistryConfigFromProps(rawProps);
  setAuthGatewayConfigFromProps(rawProps);
  setVmStatsConfigFromProps(rawProps);
  setRuntimeStatusConfigFromProps(rawProps);
  setCloudBillingConfigFromProps(rawProps);
  setPlatformManagementConfigFromProps(rawProps);
  installContractExperienceBridge(contractRuntime);
  const ready = hydrateContractStorage(contractRuntime, rawProps);
  return {
    ready,
    update(nextRawProps) {
      if (activeContractRuntime !== contractRuntime || appRoot !== host) {
        return;
      }
      if (haveEquivalentModuleProps(activeMountRawProps, nextRawProps)) {
        return;
      }
      activeMountRawProps = nextRawProps;
      setModuleRegistryConfigFromProps(nextRawProps);
      setAuthGatewayConfigFromProps(nextRawProps);
      setVmStatsConfigFromProps(nextRawProps);
      setRuntimeStatusConfigFromProps(nextRawProps);
      setCloudBillingConfigFromProps(nextRawProps);
      setPlatformManagementConfigFromProps(nextRawProps);
      render();
    },
    unmount() {
      contractRuntime.services.telemetry.event("mfe.internal.operations.unmounted", {
        moduleKey: contractRuntime.module.moduleKey,
        instanceId: contractRuntime.module.instanceId,
      });
      if (activeContractRuntime === contractRuntime) {
        contractStorageHydrationSequence += 1;
        contractStorageHydrated = false;
        contractPreferencesHydratedIdentityKey = null;
        contractStorageWriteChains.clear();
        activeMountRawProps = undefined;
        uninstallContractExperienceBridge();
        uninstallContractAuthBridge();
        activeContractRuntime = undefined;
      }
      if (mfeSearchDebounceHandle !== null) {
        window.clearTimeout(mfeSearchDebounceHandle);
        mfeSearchDebounceHandle = null;
      }
      mfeListLoading = false;
      mfeDetailsLoading = false;
      mfeDetailsLoadingModuleKey = null;
      mfeDetailsLoadSequence = 0;
      authGatewayAppsLoading = false;
      runtimeStatusLoading = false;
      runtimeStatusRunDetailLoadingId = null;
      runtimeStatusActionInFlightKey = null;
      cloudBillingLoading = false;
      platformManagementRefreshing = false;
      invalidateSystemStatusSelectionLoads();
      stopPlatformManagementStatusPoll();
      window.removeEventListener("focus", refreshPreferenceBrowserSubscriptionsFromLifecycle);
      window.removeEventListener("online", refreshPreferenceBrowserSubscriptionsFromLifecycle);
      document.removeEventListener("visibilitychange", handlePreferenceBrowserSubscriptionsVisibilityChange);
        clearDesktopFunctionSelectorDismissCapture();
        removeTouchNavigationPortal();
        uninstallInteractionScrollCapture();
        if (appRoot) {
          appRoot.innerHTML = "";
        }
      persistMfeRegistryConfig();
      persistAuthGatewayConfig();
      persistVmStatsConfig();
      persistRuntimeStatusConfig();
      persistCloudBillingConfig();
      persistPlatformManagementConfig();
      uninstallUserPreferencesOpenListener();
    },
  };
}
