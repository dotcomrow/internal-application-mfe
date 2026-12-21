import { dom } from "./dom";

const GITHUB_RUNS = "https://github.com/dotcomrow/cloudflare-shell-template-app/actions/runs";
const ACTIONS = {
  build: {
    title: "Check a build",
    description: "Create an unsigned bundle to verify the app builds.",
    button: "Build Android bundle",
    run: "Unsigned bundle",
  },
  sign: {
    title: "First Play upload",
    description: "Download a signed bundle for your first upload in Play Console.",
    button: "Build signed bundle",
    run: "Signed bundle",
  },
  upload: {
    title: "Later Play updates",
    description: "Send an update after the first Play Console upload and publishing setup.",
    button: "Submit to Internal testing",
    run: "Internal testing upload",
  },
} as const;
type BuildMode = keyof typeof ACTIONS;
type ReleaseMode = BuildMode | "list";
type StoreRun = {
  id: number;
  mode: BuildMode;
  status: string;
  conclusion: string | null;
  created_at?: string;
};

const STATUS: Record<string, { label: string; tone: string }> = {
  queued: { label: "Queued", tone: "pending" },
  requested: { label: "Queued", tone: "pending" },
  waiting: { label: "Waiting", tone: "pending" },
  pending: { label: "Waiting", tone: "pending" },
  in_progress: { label: "Running", tone: "pending" },
  success: { label: "Succeeded", tone: "success" },
  failure: { label: "Failed", tone: "disabled" },
  cancelled: { label: "Canceled", tone: "" },
  timed_out: { label: "Timed out", tone: "disabled" },
  action_required: { label: "Action required", tone: "warning" },
  completed: { label: "Completed", tone: "" },
};

const runDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function readRuns(response: unknown): StoreRun[] {
  const runs = (response as { runs?: unknown } | null)?.runs;
  if (!Array.isArray(runs)) throw new Error("The release service returned no build history.");
  return runs.filter((run): run is StoreRun => (
    Number.isSafeInteger(run?.id) && run.id > 0
    && (run.mode === "build" || run.mode === "sign" || run.mode === "upload")
    && typeof run.status === "string"
  ));
}

function renderRun(run: StoreRun): HTMLLIElement {
  const runUrl = `${GITHUB_RUNS}/${run.id}`;
  const statusKey = run.conclusion || run.status;
  const state = Object.prototype.hasOwnProperty.call(STATUS, statusKey)
    ? STATUS[statusKey]
    : { label: "Open build for status", tone: "" };
  const created = typeof run.created_at === "string" ? Date.parse(run.created_at) : NaN;
  const browserLink = { target: "_blank", rel: "noopener noreferrer", class: "store-release-link" };
  const hasBundle = run.status === "completed" && run.conclusion === "success" && run.mode !== "upload";
  return dom("li", { class: "store-release-run" },
    dom("div", { class: "store-release-run__title" },
      dom("strong", {}, ACTIONS[run.mode].run),
      dom("span", { class: state.tone ? `chip chip--${state.tone}` : "chip" }, state.label),
    ),
    dom("p", { class: "section-muted" },
      `Build ${run.id}`,
      ...(Number.isFinite(created) ? [" · ", dom("time", { datetime: new Date(created).toISOString() }, runDate.format(created))] : []),
    ),
    dom("div", { class: "inline-actions" },
      ...(hasBundle ? [dom("a", {
        ...browserLink,
        class: "store-release-link store-release-link--download",
        href: `${runUrl}#artifacts`,
        "aria-label": `Download bundle on GitHub for build ${run.id}`,
      }, "Download bundle on GitHub")] : []),
      dom("a", {
        ...browserLink,
        href: runUrl,
        "aria-label": `View build ${run.id} on GitHub`,
      }, "View build on GitHub"),
    ),
  );
}

export function createAndroidStoreReleasePanel(
  request: (mode: ReleaseMode) => Promise<unknown>,
  formatError: (error: unknown) => string,
) {
  const heading = dom("h4", { tabindex: -1 }, "Store releases");
  const status = dom("p", { class: "section-muted store-release-status", role: "status" });
  const history = dom("ul", { class: "store-release-history", "aria-label": "Recent Android builds" });
  const earlierHistory = dom("ul", { class: "store-release-history", "aria-label": "Earlier Android builds" });
  const earlierSummary = dom("summary");
  const earlierBuilds = dom("details", { class: "store-release-earlier", hidden: true }, earlierSummary, earlierHistory);
  const refreshButton = dom("button", { type: "button", class: "secondary" }, "Refresh history");
  const actions = dom("div", { class: "store-release-actions" });
  const buildButtons: HTMLButtonElement[] = [];
  let busy = false;
  let runs: StoreRun[] = [];

  function hasActiveRun() {
    return runs.some((run) => run.status !== "completed");
  }

  function updateControls() {
    refreshButton.disabled = busy;
    for (const button of buildButtons) button.disabled = busy || hasActiveRun();
  }

  async function runRequest(mode: ReleaseMode) {
    if (busy || (mode !== "list" && hasActiveRun())) return;
    busy = true;
    updateControls();
    status.classList.remove("organization-error");
    status.textContent = mode === "list" ? "Loading build history…" : "Starting the release workflow…";
    try {
      runs = readRuns(await request(mode));
      const [latest, ...earlier] = runs;
      history.replaceChildren(...(latest ? [renderRun(latest)] : []));
      earlierHistory.replaceChildren(...earlier.map(renderRun));
      earlierBuilds.hidden = earlier.length === 0;
      earlierSummary.textContent = `Earlier builds (${earlier.length})`;
      status.textContent = mode !== "list"
        ? "Workflow started. Refresh history to check its progress."
        : hasActiveRun()
          ? "A workflow is active. Refresh history to check its progress."
          : runs.length ? "" : "No Android builds yet.";
    } catch (error) {
      status.classList.add("organization-error");
      status.textContent = formatError(error);
    } finally {
      busy = false;
      updateControls();
    }
  }

  const modes = ["build", "sign", "upload"] as const;
  for (const mode of modes) {
    const action = ACTIONS[mode];
    const button = dom("button", { type: "button", class: mode === "build" ? "" : "secondary" }, action.button);
    button.addEventListener("click", () => {
      if (mode === "upload" && !window.confirm("Submit an Android build to Google Play Internal testing for Suncoast Internal Preview?")) return;
      void runRequest(mode);
    });
    buildButtons.push(button);
    actions.append(dom("div", { class: "store-release-action" },
      dom("h5", {}, action.title),
      dom("p", { class: "section-muted" }, action.description),
      button,
    ));
  }

  const refresh = () => runRequest("list");
  refreshButton.addEventListener("click", () => { void refresh(); });
  const element = dom("section", { class: "form-card store-releases", "aria-label": "Store releases" },
    dom("div", { class: "store-release-header" }, heading,
      dom("p", { class: "section-muted" }, "Google Play · Internal Preview · Internal testing")),
    actions,
    dom("div", { class: "store-release-history-header" },
      dom("h5", {}, "Build history"),
      refreshButton,
    ),
    status,
    history,
    earlierBuilds,
  );
  return { element, heading, refresh };
}
