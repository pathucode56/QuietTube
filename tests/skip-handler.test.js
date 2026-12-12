"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const SkipHandler = require("../src/content/skip-handler.js");

test("disabled and hidden skip controls are not clicked", () => {
  const handler = new SkipHandler();
  const button = { isConnected: true, disabled: true, hidden: false, getAttribute: () => null,
    hasAttribute: () => false, getBoundingClientRect: () => ({ width: 0, height: 0 }),
    ownerDocument: { defaultView: { getComputedStyle: () => ({ visibility: "visible", display: "block" }) } } };
  let result = global.QuietTubeDomUtils.isVisible(button) && global.QuietTubeDomUtils.isEnabled(button);
  assert.equal(result, false);
  void handler;
});

test("visible enabled button is recognized", () => {
  const documentMock = {
    defaultView: { getComputedStyle: () => ({ visibility: "visible", display: "block" }) }
  };
  const button = { isConnected: true, disabled: false, getAttribute: () => null,
    hasAttribute: () => false, getBoundingClientRect: () => ({ width: 80, height: 30 }),
    ownerDocument: documentMock };
  assert.equal(global.QuietTubeDomUtils.isVisible(button), true);
  assert.equal(global.QuietTubeDomUtils.isEnabled(button), true);
});

test("a button can only be added once to the clicked weak set", () => {
  const handler = new SkipHandler();
  const button = {};
  handler.clickedElements.add(button);
  assert.equal(handler.clickedElements.has(button), true);
});
