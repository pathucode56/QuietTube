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
    showDebugLogs: false, notifications: "none"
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
