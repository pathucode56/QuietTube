"use strict";

require("../src/utils/constants.js");
require("../src/utils/logger.js");
require("../src/utils/storage.js");
require("../src/content/dom-utils.js");

global.requestAnimationFrame = (callback) => setImmediate(callback);
global.cancelAnimationFrame = (id) => clearImmediate(id);
global.MutationObserver = class MutationObserver {
  static instances = [];
  constructor(callback) {
    this.callback = callback;
    this.disconnected = false;
    global.MutationObserver.instances.push(this);
  }
  observe(target, options) {
    this.target = target;
    this.options = options;
  }
  disconnect() {
    this.disconnected = true;
  }
  trigger() {
    if (!this.disconnected) this.callback([]);
  }
};
