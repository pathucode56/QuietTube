"use strict";

require("./test-setup.js");
require("../src/content/audio-manager.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const AdController = require("../src/content/ad-controller.js");
const AudioManager = require("../src/content/audio-manager.js");
require("../src/content/ad-detector.js");
require("../src/content/skip-handler.js");
const AdDetector = require("../src/content/ad-detector.js");
const SkipHandler = require("../src/content/skip-handler.js");

function makeVideo(muted = false, volume = 0.8) {
  const listeners = new Set();
  return {
    volume,
    _muted: muted,
    get muted() { return this._muted; },
    set muted(value) {
      if (this._muted === value) return;
      this._muted = value;
      for (const listener of listeners) listener();
    },
    addEventListener: (_name, listener) => listeners.add(listener),
    removeEventListener: (_name, listener) => listeners.delete(listener)
  };
}

function setupController() {
  const previousFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const previousFindVideo = global.QuietTubeDomUtils.findVideo;
  let video = makeVideo();
  global.QuietTubeDomUtils.findPlayer = () => ({});
  global.QuietTubeDomUtils.findVideo = () => video;

  const detector = {
    adActive: false,
    start() {},
    stop() { this.adActive = false; },
    detect() { return { ad: this.adActive }; }
  };
  const calls = { skipStarted: 0, skipStopped: 0, navStarted: 0, navStopped: 0 };
  const skip = {
    clickedThisAd: false,
    beginAd() { this.clickedThisAd = false; },
    start() { calls.skipStarted += 1; },
    pause() {},
    stop() { calls.skipStopped += 1; this.clickedThisAd = false; }
  };
  const navigation = { start() { calls.navStarted += 1; }, stop() { calls.navStopped += 1; } };
  const controller = new AdController();
  controller.setComponents(detector, new AudioManager(), skip, navigation);
  controller.settings = {
    enabled: true, autoMute: true, autoSkip: true, restoreAudio: true, showDebugLogs: false
  };
  controller.running = true;
  return {
    controller, detector, calls, audio: controller.audio,
    get video() { return video; },
    replaceVideo(next) { video = next; },
    cleanup() {
      global.QuietTubeDomUtils.findPlayer = previousFindPlayer;
      global.QuietTubeDomUtils.findVideo = previousFindVideo;
    }
  };
}

test("ad transitions mute, skip, and restore the user's original audio state", () => {
  const context = setupController();
  context.detector.adActive = true;
  context.controller.onAdState(true);
  assert.equal(context.video.muted, true);
  assert.equal(context.calls.skipStarted, 1);
  context.controller.onSkipClicked();
  assert.equal(context.controller.state, global.QuietTubeConstants.STATES.SKIP_CLICKED);
  context.controller.skip.clickedThisAd = true;
  context.controller.updateSettings({ ...context.controller.settings, autoSkip: false });
  context.controller.updateSettings({ ...context.controller.settings, autoSkip: true });
  assert.equal(context.controller.state, global.QuietTubeConstants.STATES.SKIP_CLICKED);

  context.detector.adActive = false;
  context.controller.onAdState(false);
  assert.equal(context.video.muted, false);
  assert.equal(context.controller.state, global.QuietTubeConstants.STATES.NORMAL_VIDEO);
  assert.equal(context.calls.skipStopped, 1);
  context.cleanup();
});

test("disabling while an ad plays stops handlers and restores audio", () => {
  const context = setupController();
  context.detector.adActive = true;
  context.controller.onAdState(true);
  context.controller.updateSettings({ ...context.controller.settings, enabled: false });
  assert.equal(context.video.muted, false);
  assert.equal(context.controller.running, false);
  assert.equal(context.calls.skipStopped, 1);
  context.cleanup();
});

test("a replacement player restores old audio and captures the active replacement", () => {
  const context = setupController();
  context.detector.adActive = true;
  context.controller.onAdState(true);
  const oldVideo = context.video;
  const newVideo = makeVideo(false, 0.45);
  context.replaceVideo(newVideo);
  context.controller.onPlayerChange();
  assert.equal(oldVideo.muted, false);
  assert.equal(newVideo.muted, true);
  context.cleanup();
});

test("disabling auto-mute mid-ad restores the captured state", () => {
  const context = setupController();
  context.detector.adActive = true;
  context.controller.onAdState(true);
  context.controller.updateSettings({ ...context.controller.settings, autoMute: false });
  assert.equal(context.video.muted, false);
  context.cleanup();
});

test("SPA navigation restores audio, clears stale state, and restarts detection", () => {
  const context = setupController();
  context.detector.adActive = true;
  context.controller.onAdState(true);
  context.controller.onNavigation("start");
  assert.equal(context.video.muted, false);
  assert.equal(context.detector.adActive, false);
  assert.equal(context.controller.state, global.QuietTubeConstants.STATES.IDLE);
  context.controller.onNavigation("finish");
  assert.equal(context.controller.running, true);
  context.cleanup();
});

test("two and three consecutive ad detections keep the same video muted", () => {
  const context = setupController();
  context.detector.adActive = true;
  context.controller.onAdState(true);
  assert.equal(context.video.muted, true);
  context.controller.onAdState(true);
  assert.equal(context.video.muted, true);
  context.controller.onAdState(true);
  assert.equal(context.video.muted, true);
  context.detector.adActive = false;
  context.controller.onAdState(false);
  assert.equal(context.video.muted, false);
  context.cleanup();
});

test("mid-roll transition applies mute and skip handlers without navigation", () => {
  const context = setupController();
  assert.equal(context.controller.state, global.QuietTubeConstants.STATES.IDLE);
  context.detector.adActive = true;
  context.controller.onAdState(true);
  assert.equal(context.video.muted, true);
  assert.equal(context.calls.skipStarted, 1);
  context.detector.adActive = false;
  context.controller.onAdState(false);
  assert.equal(context.video.muted, false);
  context.cleanup();
});

test("detector-controller-skip integration resets once per consecutive ad segment", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const originalFindVideo = global.QuietTubeDomUtils.findVideo;

  let clicks = 0;
  const button = {
    isConnected: true,
    disabled: false,
    click() { clicks += 1; },
    getAttribute: () => null,
    hasAttribute: () => false,
    classList: { contains: () => false },
    matches: () => false,
    getBoundingClientRect: () => ({ width: 80, height: 30 }),
    ownerDocument: { defaultView: { getComputedStyle: () => ({ visibility: "visible", display: "block", opacity: "1" }) } }
  };
  const video = { muted: false, volume: 0.8, src: "ad-one", currentSrc: "ad-one" };
  let creativeId = "creative-one";
  const player = {
    classList: { contains: (name) => name === "ad-showing" },
    getAttribute: (name) => name === "data-ad-creative-id" ? creativeId : null,
    querySelectorAll: () => [button],
    parentNode: null
  };
  player.parentNode = { compareDocumentPosition: () => 0 };

  global.QuietTubeDomUtils.findPlayer = () => player;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  global.QuietTubeDomUtils.findVideo = () => video;

  const controller = new AdController();
  const detector = new AdDetector((active) => controller.onAdState(active));
  const audio = new AudioManager();
  const skip = new SkipHandler(() => detector.adActive, () => controller.onSkipClicked());
  const navigation = { start() {}, stop() {} };
  detector.onAdSegmentChange = () => controller.onAdSegmentChange();
  detector.onPlayerChange = () => controller.onPlayerChange();
  controller.setComponents(detector, audio, skip, navigation);
  controller.settings = {
    enabled: true,
    autoMute: true,
    autoSkip: true,
    restoreAudio: true,
    showDebugLogs: false
  };
  controller.running = true;

  detector.evaluate();
  assert.equal(video.muted, true);
  assert.equal(clicks, 1);

  detector.evaluate();
  assert.equal(clicks, 1);

  creativeId = "creative-two";
  video.src = "ad-two";
  video.currentSrc = "ad-two";
  detector.evaluate();
  assert.equal(clicks, 2);
  detector.evaluate();
  assert.equal(clicks, 2);

  creativeId = "creative-three";
  video.src = "ad-three";
  video.currentSrc = "ad-three";
  detector.evaluate();
  assert.equal(clicks, 3);

  player.classList.contains = () => false;
  detector.evaluate();
  assert.equal(video.muted, false);

  detector.stop();
  skip.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
  global.QuietTubeDomUtils.findVideo = originalFindVideo;
});

test("temporary player absence preserves audio and prolonged absence restores it", () => {
  const originalFindPlayer = global.QuietTubeDomUtils.findPlayer;
  const originalFindHost = global.QuietTubeDomUtils.findPlayerHost;
  const originalFindVideo = global.QuietTubeDomUtils.findVideo;
  const video = makeVideo(false, 0.65);
  let currentPlayer = {
    classList: { contains: (name) => name === "ad-showing" },
    getAttribute: () => "present",
    querySelectorAll: () => [],
    parentNode: null
  };
  global.QuietTubeDomUtils.findPlayer = () => currentPlayer;
  global.QuietTubeDomUtils.findPlayerHost = () => null;
  global.QuietTubeDomUtils.findVideo = () => video;

  const controller = new AdController();
  const detector = new AdDetector((active) => controller.onAdState(active), {
    missingPlayerTimeout: 1000
  });
  const audio = new AudioManager();
  const skip = new SkipHandler(() => detector.adActive);
  const navigation = { start() {}, stop() {} };
  controller.setComponents(detector, audio, skip, navigation);
  controller.settings = {
    enabled: true,
    autoMute: true,
    autoSkip: true,
    restoreAudio: true,
    showDebugLogs: false
  };
  controller.running = true;

  detector.evaluate();
  assert.equal(video.muted, true);

  currentPlayer = null;
  detector.evaluate();
  assert.equal(detector.adActive, true);
  assert.equal(video.muted, true);

  detector.missingSince = Date.now() - 2000;
  detector.evaluate();
  assert.equal(detector.adActive, false);
  assert.equal(video.muted, false);

  detector.stop();
  skip.stop();
  global.QuietTubeDomUtils.findPlayer = originalFindPlayer;
  global.QuietTubeDomUtils.findPlayerHost = originalFindHost;
  global.QuietTubeDomUtils.findVideo = originalFindVideo;
});

test("navigation start immediately resets and restores during player absence", () => {
  const context = setupController();
  context.detector.adActive = true;
  context.controller.onAdState(true);
  assert.equal(context.video.muted, true);

  context.controller.onNavigation("start");
  assert.equal(context.video.muted, false);
  assert.equal(context.detector.adActive, false);
  assert.equal(context.controller.state, global.QuietTubeConstants.STATES.IDLE);
  assert.equal(context.calls.skipStopped, 1);
  context.cleanup();
});
