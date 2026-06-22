(function() {
  const root = document.getElementById("app");
  const previewRuntime = window.ExampleMfePreview;
  const isLocalPreview = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const vmStatsBaseUrl = asString(typeof __MFE_PREVIEW_VM_STATS_BASE_URL__ === "undefined" ? "" : __MFE_PREVIEW_VM_STATS_BASE_URL__);
  const vmStatsSystemsPath = asString(typeof __MFE_PREVIEW_VM_STATS_SYSTEMS_PATH__ === "undefined" ? "" : __MFE_PREVIEW_VM_STATS_SYSTEMS_PATH__);
  const vmStatsSnapshotPath = asString(typeof __MFE_PREVIEW_VM_STATS_SNAPSHOT_PATH__ === "undefined" ? "" : __MFE_PREVIEW_VM_STATS_SNAPSHOT_PATH__);
  const vmStatsGraphqlEndpoint = asString(typeof __MFE_PREVIEW_VM_STATS_GRAPHQL_ENDPOINT__ === "undefined" ? "" : __MFE_PREVIEW_VM_STATS_GRAPHQL_ENDPOINT__);

  if (!(previewRuntime && typeof previewRuntime.mountInternalOperationsMfe === "function" && root instanceof HTMLElement)) {
    return;
  }

  function asString(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  if (!isLocalPreview) {
    previewRuntime.mountInternalOperationsMfe(root);
    return;
  }

  const localProps = {
    moduleRegistry: {
      baseUrl: "https://cloudflare-mfe-module-registry-service-preview.suncoast.systems",
    },
  };

  const vmStatsConfig = {};
  if (vmStatsBaseUrl) {
    vmStatsConfig.baseUrl = vmStatsBaseUrl;
  }
  if (vmStatsSystemsPath) {
    vmStatsConfig.systemsPath = vmStatsSystemsPath;
  }
  if (vmStatsSnapshotPath) {
    vmStatsConfig.snapshotPath = vmStatsSnapshotPath;
  }
  if (vmStatsGraphqlEndpoint) {
    vmStatsConfig.graphqlEndpoint = vmStatsGraphqlEndpoint;
  }

  if (Object.keys(vmStatsConfig).length > 0) {
    localProps.vmStats = vmStatsConfig;
  }

  previewRuntime.mountInternalOperationsMfe(root, localProps);
})();
