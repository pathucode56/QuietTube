"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const AdDetector = require("../src/content/ad-detector.js");

function player(classes = [], adModule = null) {
  return {
    classList: { contains: (name) => classes.includes(name) },
    getAttribute: () => null,
    querySelector: (selector) => selector === ".ytp-ad-player-overlay" ? adModule : null
  };
}

test("normal video is not detected", () => {
  const detector = new AdDetector(() => {});
  const result = detector.detect(player([], null));
  assert.equal(result.ad, false);
});

test("ad begins from a strong player class", () => {
  const detector = new AdDetector(() => {});
  assert.equal(detector.detect(player(["ad-showing"], null)).ad, true);
});

test("visible ad module begins an ad state", () => {
  global.document = {
    defaultView: { getComputedStyle: () => ({ visibility: "visible", display: "block" }) }
  };
  const detector = new AdDetector(() => {});
  const ad = { isConnected: true, ownerDocument: global.document, getBoundingClientRect: () => ({ width: 100, height: 100 }) };
  assert.equal(detector.detect(player([], ad)).ad, true);
});

test("missing player is handled conservatively", () => {
  const detector = new AdDetector(() => {});
  const result = detector.detect(null);
  assert.equal(result.ad, false);
  assert.equal(result.ambiguous, true);
});
