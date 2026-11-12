# Stable Rendering for Data-Driven MFEs

This MFE treats network activity, state changes, and DOM changes as separate steps. A completed GraphQL request is not, by itself, a reason to rebuild a page.

Use this pattern for new MFEs and when migrating older views.

## Required invariants

1. Keep the shell, active page root, navigation, and long-lived controls mounted.
2. A request may update state only if it is still the current request for that resource.
3. Compare normalized previous and next state before invalidating the view.
4. Invalidate only the view that owns the changed state.
5. Reconcile independently keyed regions and preserve regions whose rendered output is unchanged.
6. Batch parallel responses into one state publication. Do not render once per response.
7. Fetch expensive detail sections on demand instead of including every section in the initial request.

## Reference flow

The System Status implementation in `preview/main.ts` is the reference example:

- `fetchVmStatsViaGraphQL` runs section requests in parallel and returns one combined snapshot.
- `getSystemStatusInitialSnapshotSections` requests summary data plus the active detail tab.
- `systemStatusSnapshotLoadSequence` rejects stale results after the selected system changes.
- `setSystemStatusSnapshotIfChanged` prevents invalidation when normalized state is unchanged.
- `renderSystemStatusView` prevents a completed background request from rendering an unrelated active view.
- `syncSystemStatusPage` preserves unchanged `data-system-status-region` elements.

The intended lifecycle is:

```text
user or poll
  -> start request generation N
  -> fetch required sections in parallel
  -> combine and normalize results
  -> reject result unless generation N is still current
  -> compare previous and next normalized state
  -> update the owning view only when state changed
  -> preserve unchanged keyed DOM regions
```

## Request-generation example

```ts
let requestSequence = 0;

async function refreshResource(resourceId: string): Promise<void> {
  const sequence = ++requestSequence;
  setLoading(resourceId, true);
  renderOwningView();

  try {
    const next = await loadAndNormalizeResource(resourceId);
    if (sequence !== requestSequence || selectedResourceId !== resourceId) return;
    if (!hasEquivalentState(resourceById[resourceId], next)) {
      resourceById[resourceId] = next;
    }
  } finally {
    if (sequence === requestSequence) {
      setLoading(resourceId, false);
      renderOwningView();
    }
  }
}
```

If the runtime transport supports per-request abort signals, abort the previous request as well. The generation check is still required because a response may already be queued when cancellation occurs.

## Region reconciliation example

Give stable, independently updateable areas explicit keys:

```ts
header.dataset.renderRegion = "header";
summary.dataset.renderRegion = "summary";
details.dataset.renderRegion = "details";
```

Build the next representation, compare regions, and retain the current node when its output is unchanged. Replacing only a changed region preserves focus, open state, selection, and scroll state elsewhere.

Do not use a global scroll-restoration hook to compensate for unnecessary DOM replacement. Fix the owner that is replacing the DOM.

## Realtime and polling rules

- Use one authoritative snapshot followed by a shell-owned WebSocket
  subscription for ongoing state, status, progress, and messages.
- Reconcile a new authoritative snapshot after reconnect before applying later
  deltas.
- Poll only as a bounded fallback while realtime is unavailable; stop the
  fallback as soon as the socket is open.
- Stop polling when its owning view is inactive.
- Do not start another request while the same resource request is active.
- Ignore stale results after navigation or selection changes.
- Render only if normalized state or a visible loading/error state changed.
- Keep summary polling separate from on-demand detail loading.
- Prefer one combined publication after parallel calls settle.
- Keep mutations, searches, pagination, and user-requested details as
  request/response operations rather than forcing them through a socket.

## Shell update rules

The shell may call the MFE `update` hook more often than application state changes. Compare incoming properties with the current properties before updating configuration or rendering. Device updates should render only when their derived layout mode changes.

## When a full render is appropriate

A full active-page replacement is appropriate when:

- navigation selects a different view;
- the page's structural mode changes;
- authentication or authorization changes the available page;
- a fatal error requires a different page shell.

Loading completion, polling, timestamps, counters, and individual GraphQL results should normally update state and reconcile an owning region instead.

## Review checklist

Before adding a new asynchronous feature, verify:

- Which view owns the result?
- Can the response become stale?
- Are multiple requests being published separately?
- Is normalized equality checked?
- What is the smallest DOM region that can change?
- Will focus, an open menu, form input, or scroll state survive?
- Does polling stop off-view and on unmount?
- Is there a regression test for these invariants?
