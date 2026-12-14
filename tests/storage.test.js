"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const storage = require("../src/utils/storage.js");

test("settings validation defaults missing and malformed fields", () => {
  const settings = storage.validateSettings({ enabled: "yes", autoSkip: false, notifications: "unexpected" });
  assert.equal(settings.enabled, true);
  assert.equal(settings.autoSkip, false);
  assert.equal(Object.prototype.hasOwnProperty.call(settings, "notifications"), false);
  assert.equal(settings.autoMute, true);
});

test("legacy notifications setting is ignored and migrated out", async () => {
  let saved = null;
  const settings = await storage.getSettings({
    get: async () => ({
      quiettube_settings: {
        enabled: false,
        autoMute: true,
        autoSkip: false,
        restoreAudio: true,
        showDebugLogs: true,
        notifications: "ad-muted"
      }
    }),
    set: async (value) => { saved = value.quiettube_settings; }
  });
  assert.equal(settings.enabled, false);
  assert.equal(settings.autoSkip, false);
  assert.equal(Object.prototype.hasOwnProperty.call(settings, "notifications"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(saved, "notifications"), false);
});

test("settings reads safely fall back on missing or failed storage", async () => {
  assert.equal((await storage.getSettings({ get: async () => ({}) })).enabled, true);
  const previousError = console.error;
  let errors = 0;
  console.error = () => { errors += 1; };
  try {
    assert.equal((await storage.getSettings({ get: async () => { throw new Error("storage unavailable"); } })).enabled, true);
  } finally {
    console.error = previousError;
  }
  assert.equal(errors, 1);
});
