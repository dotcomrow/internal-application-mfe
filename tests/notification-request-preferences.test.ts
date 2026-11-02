import assert from "node:assert/strict";
import test from "node:test";
import { notificationTestRequestPreferences } from "../preview/notification-request-preferences";

const senderPreferences = {
  primary_provider_key: "web-push:browser_push",
  fallback_provider_key: "smtp:default",
  provider_order: ["web-push:browser_push", "smtp:default"],
  channel_order: ["browser_push", "email"],
  fallback_channels: ["email"],
  browser_push_device_target: "current_device",
};

test("user targets use the recipient's server-side notification routing", () => {
  assert.equal(notificationTestRequestPreferences(senderPreferences, "user"), undefined);
});

test("current-browser targets retain a detached request preference snapshot", () => {
  const requestPreferences = notificationTestRequestPreferences(senderPreferences, "current_browser");

  assert.deepEqual(requestPreferences, senderPreferences);
  assert.notEqual(requestPreferences, senderPreferences);
});

test("building request preferences does not mutate the sender preferences", () => {
  const original = structuredClone(senderPreferences);

  notificationTestRequestPreferences(senderPreferences, "user");
  notificationTestRequestPreferences(senderPreferences, "browser_subscription");

  assert.deepEqual(senderPreferences, original);
});
