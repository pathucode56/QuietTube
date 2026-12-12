"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const NavigationHandler = require("../src/content/navigation-handler.js");

test("navigation phases reset once per SPA route and listeners clean up", () => {
  const previousWindow = global.window;
  const previousDocument = global.document;
  const previousLocation = global.location;
  const listeners = new Map();
  const makeTarget = () => ({
    addEventListener(name, callback) {
      const key = `${this.targetName}:${name}`;
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key).add(callback);
    },
    removeEventListener(name, callback) {
      listeners.get(`${this.targetName}:${name}`)?.delete(callback);
    }
  });
  global.window = makeTarget();
  global.window.targetName = "window";
  global.document = makeTarget();
  global.document.targetName = "document";
  global.location = { href: "https://www.youtube.com/watch?v=old" };
  const phases = [];
  const handler = new NavigationHandler((phase) => phases.push(phase));

  handler.start();
  listeners.get("document:yt-navigate-start").forEach((callback) => callback());
  global.location.href = "https://www.youtube.com/watch?v=new";
  listeners.get("document:yt-navigate-finish").forEach((callback) => callback());
  listeners.get("window:yt-navigate-finish").forEach((callback) => callback());
  assert.deepEqual(phases, ["start", "finish"]);

  global.location.href = "https://www.youtube.com/watch?v=back";
  listeners.get("window:popstate").forEach((callback) => callback());
  assert.equal(phases[phases.length - 1], "change");
  global.location.href = "https://www.youtube.com/watch?v=finish-only";
  listeners.get("document:yt-navigate-finish").forEach((callback) => callback());
  assert.equal(phases[phases.length - 1], "change");
  const phaseCount = phases.length;
  listeners.get("window:yt-navigate-finish").forEach((callback) => callback());
  assert.equal(phases.length, phaseCount);
  handler.stop();
  assert.equal([...listeners.values()].every((set) => set.size === 0), true);

  global.window = previousWindow;
  global.document = previousDocument;
  global.location = previousLocation;
});
