"use strict";

require("./test-setup.js");
require("../src/utils/constants.js");
require("../src/utils/logger.js");
require("../src/utils/storage.js");
require("../src/content/dom-utils.js");
require("../src/content/ad-detector.js");
require("../src/content/audio-manager.js");
require("../src/content/skip-handler.js");
require("../src/content/navigation-handler.js");
require("../src/content/ad-controller.js");

const test = require("node:test");
const assert = require("node:assert/strict");

test("content controller applies options changes from chrome.storage immediately", async () => {
  const defaults = {
    enabled: true, autoMute: true, autoSkip: true, restoreAudio: true,
    showDebugLogs: false
  };
  let storageListener;
  global.document = { querySelector: () => null, addEventListener() {}, removeEventListener() {} };
  global.location = { href: "https://www.youtube.com/watch?v=test" };
  global.window = { addEventListener() {}, removeEventListener() {} };
  global.chrome = {
    storage: {
      local: { get: async () => ({ quiettube_settings: defaults }), set: async () => {} },
      onChanged: { addListener: (listener) => { storageListener = listener; } }
    },
    runtime: { onMessage: { addListener() {} } }
  };
  delete global.QuietTubeContentInitialized;
  delete require.cache[require.resolve("../src/content/content.js")];
  require("../src/content/content.js");
  await new Promise((resolve) => setImmediate(resolve));

  const updated = { ...defaults, autoMute: false, autoSkip: false };
  storageListener({ quiettube_settings: { newValue: updated } }, "local");
  assert.equal(global.QuietTubeController.settings.autoMute, false);
  assert.equal(global.QuietTubeController.settings.autoSkip, false);
  assert.equal(global.QuietTubeController.running, true);

  const disabled = { ...updated, enabled: false };
  storageListener({ quiettube_settings: { newValue: disabled } }, "local");
  assert.equal(global.QuietTubeController.running, false);
});

test("initialization does not override settings changed while storage is loading", async () => {
  const defaults = {
    enabled: true, autoMute: true, autoSkip: true, restoreAudio: true,
    showDebugLogs: false
  };
  let storageListener;
  let resolveStoredSettings;
  global.document = { querySelector: () => null, addEventListener() {}, removeEventListener() {} };
  global.location = { href: "https://www.youtube.com/watch?v=test" };
  global.window = { addEventListener() {}, removeEventListener() {} };
  global.chrome = {
    storage: {
      local: {
        get: () => new Promise((resolve) => { resolveStoredSettings = resolve; }),
        set: async () => {}
      },
      onChanged: { addListener: (listener) => { storageListener = listener; } }
    },
    runtime: { onMessage: { addListener() {} } }
  };
  delete global.QuietTubeContentInitialized;
  delete require.cache[require.resolve("../src/content/content.js")];
  require("../src/content/content.js");
  await new Promise((resolve) => setImmediate(resolve));

  storageListener({
    quiettube_settings: {
      newValue: { ...defaults, enabled: false }
    }
  }, "local");
  assert.equal(global.QuietTubeController.running, false);

  resolveStoredSettings({ quiettube_settings: defaults });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(global.QuietTubeController.running, false);
});

test("content message listener requires a boolean enabled payload", async () => {
  const defaults = {
    enabled: true, autoMute: true, autoSkip: true, restoreAudio: true,
    showDebugLogs: false
  };
  let messageListener;
  let savedSettings = null;
  global.document = { querySelector: () => null, addEventListener() {}, removeEventListener() {} };
  global.location = { href: "https://www.youtube.com/watch?v=test" };
  global.window = { addEventListener() {}, removeEventListener() {} };
  global.chrome = {
    storage: {
      local: {
        get: async () => ({ quiettube_settings: defaults }),
        set: async (_value) => {}
      },
      onChanged: { addListener() {} }
    },
    runtime: {
      onMessage: { addListener: (listener) => { messageListener = listener; } }
    }
  };
  const storage = global.QuietTubeStorage;
  const originalSaveSettings = storage.saveSettings;
  storage.saveSettings = async (settings) => { savedSettings = settings; };

  delete global.QuietTubeContentInitialized;
  delete require.cache[require.resolve("../src/content/content.js")];
  require("../src/content/content.js");
  await new Promise((resolve) => setImmediate(resolve));

  let response = null;
  const malformedPayloads = [
    null,
    "quiettube:set-enabled",
    { type: "quiettube:set-enabled" },
    { type: "quiettube:set-enabled", enabled: "false" },
    { type: "quiettube:set-enabled", enabled: 1 },
    { type: "quiettube:set-enabled", enabled: {} }
  ];
  for (const payload of malformedPayloads) {
    const result = messageListener(payload, {}, (value) => { response = value; });
    if (payload && typeof payload === "object" && payload.type === "quiettube:set-enabled") {
      assert.equal(result, true);
      assert.equal(response.error, "Invalid enabled setting. Expected a boolean.");
    } else {
      assert.equal(result, false);
    }
  }

  response = null;
  let validResult = messageListener(
    { type: "quiettube:set-enabled", enabled: false },
    {},
    (value) => { response = value; }
  );
  assert.equal(validResult, true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(savedSettings.enabled, false);
  assert.equal(response.enabled, false);
  assert.equal(global.QuietTubeController.settings.enabled, false);

  response = null;
  validResult = messageListener(
    { type: "quiettube:set-enabled", enabled: true },
    {},
    (value) => { response = value; }
  );
  assert.equal(validResult, true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(savedSettings.enabled, true);
  assert.equal(global.QuietTubeController.settings.enabled, true);

  storage.saveSettings = originalSaveSettings;
});
