import assert from "node:assert/strict";
import test from "node:test";
import { persistPreferencesIndependently } from "../src/decoupled-preferences";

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
