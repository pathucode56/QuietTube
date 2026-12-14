"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const AudioManager = require("../src/content/audio-manager.js");

function makeVideo(muted, volume) {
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
    addEventListener: (name, listener) => { if (name === "volumechange") listeners.add(listener); },
    removeEventListener: (name, listener) => { if (name === "volumechange") listeners.delete(listener); }
  };
}

test("mutes and restores an originally unmuted video", () => {
  const manager = new AudioManager();
  const video = makeVideo(false, 0.8);
  manager.captureAndMute(video);
  assert.equal(video.muted, true);
  assert.equal(video.volume, 0.8);
  manager.restore(video);
  assert.equal(video.muted, false);
  assert.equal(video.volume, 0.8);
});

test("does not unmute an originally muted video", () => {
  const manager = new AudioManager();
  const video = makeVideo(true, 0.6);
  manager.captureAndMute(video);
  manager.restore(video);
  assert.equal(video.muted, true);
  assert.equal(video.volume, 0.6);
});

test("navigation reset restores safely", () => {
  const manager = new AudioManager();
  const video = makeVideo(false, 1);
  manager.captureAndMute(video);
  manager.reset();
  assert.equal(video.muted, false);
  assert.equal(video.volume, 1);
});

test("user volume change during ad is preserved", () => {
  const manager = new AudioManager();
  const video = makeVideo(false, 0.7);
  manager.captureAndMute(video);
  video.volume = 0.35;
  manager.restore(video);
  assert.equal(video.volume, 0.35);
});

test("user unmute during ad is preserved on restoration", () => {
  const manager = new AudioManager();
  const video = makeVideo(false, 0.7);
  manager.captureAndMute(video);
  video.muted = false;
  manager.restore(video);
  assert.equal(video.muted, false);
});

test("user mute during ad is preserved when playback began unmuted", () => {
  const manager = new AudioManager();
  const video = makeVideo(false, 0.7);
  manager.captureAndMute(video);
  video.muted = false;
  video.muted = true;
  manager.restore(video);
  assert.equal(video.muted, true);
});

test("replaced player restores the old video and captures the new video", () => {
  const manager = new AudioManager();
  const oldVideo = makeVideo(false, 0.7);
  const newVideo = makeVideo(false, 0.4);
  manager.captureAndMute(oldVideo);
  manager.captureAndMute(newVideo);
  assert.equal(oldVideo.muted, false);
  assert.equal(newVideo.muted, true);
  manager.restore();
  assert.equal(newVideo.muted, false);
});

test("second and third consecutive ad checks keep the same video muted", () => {
  const manager = new AudioManager();
  const video = makeVideo(false, 0.8);
  manager.captureAndMute(video);
  assert.equal(video.muted, true);
  manager.captureAndMute(video);
  assert.equal(video.muted, true);
  manager.captureAndMute(video);
  assert.equal(video.muted, true);
  manager.restore();
  assert.equal(video.muted, false);
});

test("does not re-mute after the user manually unmutes during consecutive ads", () => {
  const manager = new AudioManager();
  const video = makeVideo(false, 0.7);
  manager.captureAndMute(video);
  video.muted = false;
  manager.captureAndMute(video);
  assert.equal(video.muted, false);
  manager.captureAndMute(video);
  assert.equal(video.muted, false);
  manager.restore();
  assert.equal(video.muted, false);
});
