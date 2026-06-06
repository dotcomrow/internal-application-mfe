(function() {
  const root = document.getElementById("app");
  const previewRuntime = window.ExampleMfePreview;
  const isLocalPreview = ["localhost", "127.0.0.1"].includes(window.location.hostname);

  if (!(previewRuntime && typeof previewRuntime.mountInternalOperationsMfe === "function" && root instanceof HTMLElement)) {
    return;
  }

  if (!isLocalPreview) {
    previewRuntime.mountInternalOperationsMfe(root);
    return;
  }

  previewRuntime.mountInternalOperationsMfe(root, {
    moduleRegistry: {
      baseUrl: "https://cloudflare-mfe-module-registry-service-preview.suncoast.systems",
    },
  });
})();
