"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const AdDetector = require("../src/content/ad-detector.js");

function player(classes = [], status = null, overlay = null) {
  return {
    classList: { contains: (name) => classes.includes(name) },
    getAttribute: (name) => name === "data-ad-status" ? status : null,
    querySelector: (selector) => selector === ".ytp-ad-player-overlay" ? overlay : null
  };
}

test("normal video is not detected", () => {
  const detector = new AdDetector(() => {});
  const result = detector.detect(player([], null));
  assert.equal(result.ad, false);
  assert.equal(result.ambiguous, true);
});

test("ad begins from a strong player class", () => {
  const detector = new AdDetector(() => {});
  assert.equal(detector.detect(player(["ad-showing"], null)).ad, true);
});

test("ad creation and preview classes are not active ad signals", () => {
  const detector = new AdDetector(() => {});
  assert.equal(detector.detect(player(["ad-created", "ad-preview"])).ad, false);
});

test("explicit active ad status is recognized but a visible generic overlay is not", () => {
  const detector = new AdDetector(() => {});
  assert.equal(detector.detect(player([], "present")).ad, true);
  const visibleOverlay = { isConnected: true };
  assert.equal(detector.detect(player([], null, visibleOverlay)).ad, false);
});

test("missing player is handled conservatively", () => {
  const detector = new AdDetector(() => {});
  const result = detector.detect(null);
  assert.equal(result.ad, false);
  assert.equal(result.ambiguous, true);
});

test("active ad state is retained while a player is temporarily missing", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const detection = [];
  let currentPlayer = player(["ad-showing"]);
  global.QuietTubeDomUtils.findPlayer = () => currentPlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  const detector = new AdDetector((active) => detection.push(active));
  detector.adActive = true;
  currentPlayer = null;
  detector.evaluate();
  assert.equal(detector.adActive, true);
  assert.deepEqual(detection, []);
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
});

test("temporary player absence preserves ad state beyond one evaluation", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const transitions = [];
  let currentPlayer = player(["ad-showing"]);
  global.QuietTubeDomUtils.findPlayer = () => currentPlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  const detector = new AdDetector((active) => transitions.push(active), {
    missingPlayerTimeout: 3000
  });
  detector.evaluate();
  assert.equal(detector.adActive, true);

  currentPlayer = null;
  detector.evaluate();
  assert.equal(detector.adActive, true);
  assert.equal(transitions.length, 1);

  detector.evaluate();
  assert.equal(detector.adActive, true);
  assert.equal(transitions.length, 1);

  detector.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
});

test("prolonged player absence reconciles stale active ad state", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const transitions = [];
  let currentPlayer = player(["ad-showing"]);
  global.QuietTubeDomUtils.findPlayer = () => currentPlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  const detector = new AdDetector((active) => transitions.push(active), {
    missingPlayerTimeout: 1000
  });
  detector.evaluate();
  currentPlayer = null;
  const originalNow = Date.now;
  Date.now = () => 10000;
  detector.evaluate();
  detector.missingSince = 8500;
  detector.evaluate();
  assert.equal(detector.adActive, false);
  assert.deepEqual(transitions, [true, false]);
  Date.now = originalNow;
  detector.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
});

test("ad state transitions are emitted once for consecutive ads", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  let currentPlayer = player([]);
  const transitions = [];
  global.QuietTubeDomUtils.findPlayer = () => currentPlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  const detector = new AdDetector((active) => transitions.push(active));
  detector.evaluate();
  currentPlayer = player(["ad-showing"]);
  detector.evaluate();
  currentPlayer = player(["ad-interrupting"]);
  detector.evaluate();
  currentPlayer = player([]);
  detector.evaluate();
  assert.deepEqual(transitions, [true, false]);
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
});

test("rebinds observers when the player or its host is replaced", async () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const sharedParent = {};
  const firstHost = { parentNode: sharedParent };
  const secondHost = { parentNode: sharedParent };
  let currentHost = firstHost;
  let currentPlayer = player(["ad-showing"]);
  currentPlayer.parentNode = firstHost;
  global.QuietTubeDomUtils.findPlayer = () => currentPlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => currentHost;
  const playerChanges = [];
  const detector = new AdDetector(() => {});
  detector.onPlayerChange = (nextPlayer) => playerChanges.push(nextPlayer);
  detector.start();

  const hostObserver = global.MutationObserver.instances.find((observer) => observer.target === firstHost);
  currentPlayer = player(["ad-showing"]);
  currentPlayer.parentNode = firstHost;
  hostObserver.trigger();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(detector.player, currentPlayer);

  const hostParentObserver = global.MutationObserver.instances.find((observer) => observer.target === sharedParent);
  const replacementPlayer = player(["ad-showing"]);
  replacementPlayer.parentNode = secondHost;
  currentHost = secondHost;
  currentPlayer = replacementPlayer;
  hostParentObserver.trigger();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(detector.host, secondHost);
  assert.equal(detector.player, replacementPlayer);
  assert.equal(playerChanges.length, 2);

  detector.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
});

test("notifies the controller when a video element appears or is replaced", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const originalFindVideo = global.QuietTubeDomUtils.findVideo;
  let currentVideo = null;
  const activePlayer = player(["ad-showing"]);
  global.QuietTubeDomUtils.findPlayer = () => activePlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  global.QuietTubeDomUtils.findVideo = () => currentVideo;
  let changes = 0;
  const detector = new AdDetector(() => {});
  detector.onPlayerChange = () => { changes += 1; };
  detector.evaluate();
  currentVideo = {};
  detector.evaluate();
  currentVideo = {};
  detector.evaluate();
  assert.equal(changes, 2);
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
  global.QuietTubeDomUtils.findVideo = originalFindVideo;
});

test("mid-roll transition is detected while observers remain active", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  let currentPlayer = player([]);
  const transitions = [];
  global.QuietTubeDomUtils.findPlayer = () => currentPlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  const detector = new AdDetector((active) => transitions.push(active));
  detector.evaluate();
  currentPlayer = player(["ad-interrupting"]);
  detector.evaluate();
  assert.deepEqual(transitions, [true]);
  detector.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
});

test("missing player is recovered by retry logic", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  let currentPlayer = null;
  global.QuietTubeDomUtils.findPlayer = () => currentPlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  const detector = new AdDetector(() => {});
  detector.start();
  assert.equal(detector.player, null);
  currentPlayer = player(["ad-showing"]);
  detector.evaluate();
  assert.equal(detector.player, currentPlayer);
  assert.equal(detector.adActive, true);
  detector.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
});

test("stop clears stale absence and segment state before restart", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  global.QuietTubeDomUtils.findPlayer = () => player(["ad-showing"]);
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  const detector = new AdDetector(() => {});
  detector.missingSince = 1234;
  detector.lastAdSegmentSignature = "ad-identity";
  detector.stop();
  assert.equal(detector.missingSince, null);
  assert.equal(detector.lastAdSegmentSignature, null);
  assert.equal(detector.retryTimer, null);
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
});

test("stable active-ad polls do not emit repeated segment changes", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const originalFindVideo = global.QuietTubeDomUtils.findVideo;
  const video = { src: "https://example.test/ad-one", currentSrc: "https://example.test/ad-one" };
  const activePlayer = player(["ad-showing"], "present");
  const segmentChanges = [];
  global.QuietTubeDomUtils.findPlayer = () => activePlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  global.QuietTubeDomUtils.findVideo = () => video;
  const detector = new AdDetector(() => {});
  detector.onAdSegmentChange = () => segmentChanges.push(true);
  detector.evaluate();
  detector.evaluate();
  detector.evaluate();
  assert.deepEqual(segmentChanges, []);
  detector.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
  global.QuietTubeDomUtils.findVideo = originalFindVideo;
});

test("changed ad source or identity emits a segment change exactly once", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const originalFindVideo = global.QuietTubeDomUtils.findVideo;
  const video = { src: "https://example.test/ad-one", currentSrc: "https://example.test/ad-one" };
  const activePlayer = player(["ad-showing"], "present");
  activePlayer.getAttribute = (name) => name === "data-ad-status"
    ? "present"
    : name === "data-ad-creative-id"
      ? "creative-one"
      : null;
  const segmentChanges = [];
  global.QuietTubeDomUtils.findPlayer = () => activePlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  global.QuietTubeDomUtils.findVideo = () => video;
  const detector = new AdDetector(() => {});
  detector.onAdSegmentChange = () => segmentChanges.push(true);
  detector.evaluate();
  video.src = "https://example.test/ad-two";
  video.currentSrc = "https://example.test/ad-two";
  detector.evaluate();
  detector.evaluate();
  activePlayer.getAttribute = (name) => name === "data-ad-status"
    ? "present"
    : name === "data-ad-creative-id"
      ? "creative-two"
      : null;
  detector.evaluate();
  detector.evaluate();
  assert.equal(segmentChanges.length, 2);
  detector.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
  global.QuietTubeDomUtils.findVideo = originalFindVideo;
});
