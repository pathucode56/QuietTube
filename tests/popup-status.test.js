"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { getActiveTabStatus, render } = require("../src/popup/popup.js");

function installPopupDocument() {
  const elements = new Map();
  for (const id of ["masterToggle", "toggleLabel", "statusDot", "extensionStatus", "tabStatus", "playerStatus",
    "muteStatus", "skipStatus", "restoreStatus"]) {
    elements.set(id, {
      textContent: "",
      style: {},
      attributes: {},
      classList: { toggle(name, enabled) { this[name] = enabled; } },
      setAttribute(name, value) { this.attributes[name] = value; }
    });
  }
  global.document = { getElementById: (id) => elements.get(id) };
  return elements;
}

test("reports YouTube tab and reload requirement when no content response exists", async () => {
  global.chrome = {
    tabs: {
      query: async () => [{ id: 8, url: "https://www.youtube.com/watch?v=demo" }],
      sendMessage: async () => { throw new Error("Receiving end does not exist"); }
    }
  };
  const status = await getActiveTabStatus({ enabled: true });
  assert.equal(status.youTubeTab, true);
  assert.equal(status.scriptAvailable, false);
  assert.equal(status.playerState, "unavailable");
});

test("reports content script player state without inventing state", async () => {
  global.chrome = {
    tabs: {
      query: async () => [{ id: 8, url: "https://music.youtube.com/watch?v=demo" }],
      sendMessage: async () => ({ playerAvailable: true, playerState: "normal video" })
    }
  };
  const status = await getActiveTabStatus({ enabled: true });
  assert.equal(status.youTubeTab, true);
  assert.equal(status.scriptAvailable, true);
  assert.equal(status.playerState, "normal video");
});

test("reports a non-YouTube active tab as not detected", async () => {
  global.chrome = { tabs: { query: async () => [{ id: 9, url: "https://example.com" }] } };
  const status = await getActiveTabStatus({ enabled: true });
  assert.equal(status.youTubeTab, false);
  assert.equal(status.playerState, "unavailable");
});

test("renders reload-needed and unavailable-player status distinctly", () => {
  const elements = installPopupDocument();
  render(
    { enabled: true, autoMute: true, autoSkip: true, restoreAudio: true },
    { youTubeTab: true, scriptAvailable: false, playerState: "unavailable" }
  );
  assert.equal(elements.get("tabStatus").textContent, "Reload required");
  assert.equal(elements.get("playerStatus").textContent, "unavailable");

  render(
    { enabled: true, autoMute: true, autoSkip: true, restoreAudio: true },
    { youTubeTab: true, scriptAvailable: true, playerState: "ad detected" }
  );
  assert.equal(elements.get("tabStatus").textContent, "Detected");
  assert.equal(elements.get("playerStatus").textContent, "ad detected");
});
