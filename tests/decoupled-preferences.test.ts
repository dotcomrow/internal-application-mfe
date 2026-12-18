import assert from "node:assert/strict";
import test from "node:test";
import {
  loadPreferencesResiliently,
  loadPreferencesUntilAvailable,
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
