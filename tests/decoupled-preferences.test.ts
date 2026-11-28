import assert from "node:assert/strict";
import test from "node:test";
import {
  loadPreferencesResiliently,
  loadPreferencesUntilAvailable,
  persistPreferencesIndependently,
} from "../src/decoupled-preferences";

test("loads the initial preference snapshot", async () => {
  const result = await loadPreferencesResiliently(async () => ({ sorting: "newest" }));

  assert.deepEqual(result, { status: "loaded", value: { sorting: "newest" } });
});

test("keeps preference-load failures nonfatal", async () => {
  const loadError = new Error("upstream 401");
  const result = await loadPreferencesResiliently(async () => {
    throw loadError;
  });

  assert.equal(result.status, "failed");
  if (result.status === "failed") {
    assert.equal(result.error, loadError);
  }
});

test("retries preference loading until the account snapshot is available", async () => {
  let loadAttempts = 0;
  const retryDelays: number[] = [];
  const failedAttempts: number[] = [];

  const result = await loadPreferencesUntilAvailable(
    async () => {
      loadAttempts += 1;
      if (loadAttempts < 3) throw new Error("temporary upstream failure");
      return { sorting: "newest" };
    },
    {
      shouldContinue: () => true,
      wait: async (delayMs) => {
        retryDelays.push(delayMs);
      },
      onFailure: (_error, attempt) => {
        failedAttempts.push(attempt);
      },
    },
  );

  assert.deepEqual(result, {
    status: "loaded",
    value: { sorting: "newest" },
    failedAttempts: 2,
  });
  assert.deepEqual(retryDelays, [250, 500]);
  assert.deepEqual(failedAttempts, [1, 2]);
});

test("cancels preference retries when the mount or identity changes", async () => {
  let active = true;
  let waits = 0;

  const result = await loadPreferencesUntilAvailable(
    async () => {
      throw new Error("session changed");
    },
    {
      shouldContinue: () => active,
      wait: async () => {
        waits += 1;
        active = false;
      },
    },
  );

  assert.deepEqual(result, { status: "cancelled", failedAttempts: 1 });
  assert.equal(waits, 1);
});

test("persists preferences without running an unchanged side effect", async () => {
  const calls: string[] = [];

  const result = await persistPreferencesIndependently(() => {
    calls.push("preferences");
  });

  assert.deepEqual(calls, ["preferences"]);
  assert.deepEqual(result, { status: "skipped" });
});

test("persists preferences before running an independent side effect", async () => {
  const calls: string[] = [];

  const result = await persistPreferencesIndependently(
    () => {
      calls.push("preferences");
    },
    async () => {
      calls.push("routing");
      return { selectedDeviceCount: 2 };
    },
  );

  assert.deepEqual(calls, ["preferences", "routing"]);
  assert.deepEqual(result, { status: "succeeded", value: { selectedDeviceCount: 2 } });
});

test("reports a side-effect failure after preferences have been persisted", async () => {
  const calls: string[] = [];
  const routingError = new Error("routing unavailable");

  const result = await persistPreferencesIndependently(
    () => {
      calls.push("preferences");
    },
    async () => {
      calls.push("routing");
      throw routingError;
    },
  );

  assert.deepEqual(calls, ["preferences", "routing"]);
  assert.equal(result.status, "failed");
  if (result.status === "failed") {
    assert.equal(result.error, routingError);
  }
});

test("does not run the side effect when preference persistence fails", async () => {
  const calls: string[] = [];
  const persistenceError = new Error("preferences unavailable");

  await assert.rejects(
    persistPreferencesIndependently(
      async () => {
        calls.push("preferences");
        throw persistenceError;
      },
      async () => {
        calls.push("routing");
      },
    ),
    persistenceError,
  );

  assert.deepEqual(calls, ["preferences"]);
});
