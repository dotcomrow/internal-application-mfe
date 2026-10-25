(function () {
  const root = document.getElementById("app");
  if (!(root instanceof HTMLElement)) return;

  root.innerHTML = `
    <main style="font: 16px/1.5 system-ui; max-width: 48rem; margin: 4rem auto; padding: 0 1.5rem;">
      <h1>Contract host required</h1>
      <p>
        The internal operations MFE is contract-only. Mount it through a shell-v1 development
        host that supplies every required capability from <code>module.contract.json</code>.
      </p>
      <p>The standalone preview no longer creates compatibility globals or direct transports.</p>
    </main>
  `;
})();
