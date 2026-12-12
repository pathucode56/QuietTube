"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const AudioManager = require("../src/content/audio-manager.js");

test("mutes and restores an originally unmuted video", () => {
  const manager = new AudioManager();
  const video = { muted: false, volume: 0.8 };
  manager.captureAndMute(video);
  assert.equal(video.muted, true);
  assert.equal(video.volume, 0);
  manager.restore(video);
  assert.equal(video.muted, false);
  assert.equal(video.volume, 0.8);
});

test("does not unmute an originally muted video", () => {
  const manager = new AudioManager();
  const video = { muted: true, volume: 0.6 };
  manager.captureAndMute(video);
  manager.restore(video);
  assert.equal(video.muted, true);
  assert.equal(video.volume, 0.6);
});

test("navigation reset restores safely", () => {
  const manager = new AudioManager();
  const video = { muted: false, volume: 1 };
  manager.captureAndMute(video);
  manager.reset(video);
  assert.equal(video.muted, false);
  assert.equal(video.volume, 1);
});

test("user volume change during ad is preserved", () => {
  const manager = new AudioManager();
  const video = { muted: false, volume: 0.7 };
  manager.captureAndMute(video);
  video.volume = 0.35;
  manager.restore(video);
  assert.equal(video.volume, 0.35);
});
