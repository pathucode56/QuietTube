"use strict";

require("./test-setup.js");
require("../src/content/audio-manager.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const AdController = require("../src/content/ad-controller.js");
const AudioManager = require("../src/content/audio-manager.js");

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
