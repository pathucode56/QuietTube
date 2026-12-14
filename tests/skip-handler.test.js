"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const SkipHandler = require("../src/content/skip-handler.js");

function makeButton({ disabled = false, width = 80, official = true } = {}) {
  let clicks = 0;
  return {
    isConnected: true,
    disabled,
    click: () => { clicks += 1; },
    get clicks() { return clicks; },
    getAttribute: (name) => name === "aria-disabled" && disabled ? "true" : null,
    hasAttribute: () => false,
    classList: { contains: () => false },
    matches: (selector) => selector === ":disabled" && disabled,
    getBoundingClientRect: () => ({ width, height: 30 }),
    ownerDocument: { defaultView: { getComputedStyle: () => ({ visibility: "visible", display: "block", opacity: "1" }) } },
    official
  };
}

function installPlayer(button) {
  const previous = global.QuietTubeDomUtils.findPlayer;
  global.QuietTubeDomUtils.findPlayer = () => ({
    querySelectorAll(selector) {
      return selector === ".ytp-ad-skip-button" && button.official ? [button] : [];
    }
  });
  return () => { global.QuietTubeDomUtils.findPlayer = previous; };
}

test("does not start or click when an advertisement is not confirmed", () => {
  const button = makeButton();
  const restore = installPlayer(button);
  const handler = new SkipHandler(() => false);
  handler.start();
  assert.equal(handler.running, false);
  assert.equal(handler.check(), false);
  assert.equal(button.clicks, 0);
  restore();
});

test("does not click a hidden or disabled official control", () => {
  const hidden = makeButton({ width: 0 });
  const restore = installPlayer(hidden);
  const hiddenHandler = new SkipHandler(() => true);
  hiddenHandler.start();
  assert.equal(hidden.clicks, 0);
  hiddenHandler.stop();
  restore();

  const disabled = makeButton({ disabled: true });
  const restoreDisabled = installPlayer(disabled);
  const disabledHandler = new SkipHandler(() => true);
  disabledHandler.start();
  assert.equal(disabled.clicks, 0);
  disabledHandler.stop();
  restoreDisabled();

  const visuallyDisabled = makeButton();
  visuallyDisabled.classList = { contains: (name) => name === "ytp-ad-skip-button-disabled" };
  const restoreClass = installPlayer(visuallyDisabled);
  const classDisabledHandler = new SkipHandler(() => true);
  classDisabledHandler.start();
  assert.equal(visuallyDisabled.clicks, 0);
  classDisabledHandler.stop();
  restoreClass();
});

test("clicks an official visible enabled control once during an active ad", () => {
  const button = makeButton();
  const restore = installPlayer(button);
  let active = true;
  const handler = new SkipHandler(() => active);
  handler.start();
  assert.equal(button.clicks, 1);
  assert.equal(handler.check(), false);
  active = false;
  assert.equal(handler.check(), false);
  assert.equal(button.clicks, 1);
  handler.stop();
  restore();
});

test("does not treat a generic aria-labelled button as official", () => {
  const button = makeButton({ official: false });
  const restore = installPlayer(button);
  const handler = new SkipHandler(() => true);
  handler.start();
  assert.equal(button.clicks, 0);
  handler.stop();
  restore();
});

test("clicks a delayed Skip Ad button when it becomes available", async () => {
  let button = null;
  const player = {
    querySelectorAll(selector) {
      return selector === ".ytp-ad-skip-button" && button ? [button] : [];
    }
  };
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  global.QuietTubeDomUtils.findPlayer = () => player;
  let callbackCount = 0;
  const handler = new SkipHandler(() => true, () => { callbackCount += 1; });
  handler.start();
  button = makeButton();
  const observer = global.MutationObserver.instances.find((candidate) => candidate.target === player && !candidate.disconnected);
  observer.trigger();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(button.clicks, 1);
  assert.equal(callbackCount, 1);
  handler.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
});

test("can click the same reused control once in each separate ad", () => {
  const button = makeButton();
  const restore = installPlayer(button);
  const handler = new SkipHandler(() => true);
  handler.start();
  assert.equal(button.clicks, 1);
  handler.stop();
  handler.start();
  assert.equal(button.clicks, 2);
  handler.stop();
  restore();
});

test("can handle a second ad after the first official skip control is removed", () => {
  let button = makeButton();
  const player = {
    querySelectorAll(selector) {
      return selector === ".ytp-ad-skip-button" ? [button] : [];
    }
  };
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  global.QuietTubeDomUtils.findPlayer = () => player;
  const handler = new SkipHandler(() => true);
  handler.start();
  assert.equal(button.clicks, 1);
  button.isConnected = false;
  button = makeButton();
  assert.equal(handler.check(), true);
  assert.equal(button.clicks, 1);
  handler.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
});

test("stopping clears retry and frame handles", () => {
  const restore = installPlayer(makeButton());
  const handler = new SkipHandler(() => true);
  handler.start();
  assert.notEqual(handler.retryTimer, null);
  handler.stop();
  assert.equal(handler.retryTimer, null);
  assert.equal(handler.pendingFrame, null);
  assert.equal(handler.running, false);
  restore();
});

test("rebinds and recovers when the skip player is replaced", () => {
  const button = makeButton();
  let player = {
    querySelectorAll(selector) {
      return selector === ".ytp-ad-skip-button" ? [button] : [];
    }
  };
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  global.QuietTubeDomUtils.findPlayer = () => player;
  const handler = new SkipHandler(() => true);
  handler.start();
  assert.equal(button.clicks, 1);
  const replacementButton = makeButton();
  player = {
    querySelectorAll(selector) {
      return selector === ".ytp-ad-skip-button" ? [replacementButton] : [];
    }
  };
  handler.check();
  assert.equal(replacementButton.clicks, 1);
  handler.beginAd();
  handler.check();
  assert.equal(replacementButton.clicks, 2);
  handler.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
});
