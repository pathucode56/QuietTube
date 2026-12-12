"use strict";

require("./test-setup.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const NavigationHandler = require("../src/content/navigation-handler.js");

test("navigation handler tracks URL and exposes cleanup", () => {
  const originalWindow = global.window;
  const originalDocument = global.document;
  const listeners = {};
  global.window = {
    addEventListener: (name, callback) => { listeners[name] = callback; },
    removeEventListener: (name, callback) => { delete listeners[name]; }
  };
  global.document = {
    querySelector: () => null,
    querySelectorAll: () => []
  };
  global.location = { href: "https://www.youtube.com/watch?v=old" };
  let navigations = 0;
  const handler = new NavigationHandler(() => { navigations += 1; });
  assert.equal(typeof handler.stop, "function");
  handler.stop();
  global.location.href = "https://www.youtube.com/watch?v=new";
  assert.equal(navigations, 0);
  global.window = originalWindow;
  global.document = originalDocument;
});
