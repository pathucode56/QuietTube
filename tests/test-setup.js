"use strict";

require("../src/utils/constants.js");
require("../src/utils/logger.js");
require("../src/utils/storage.js");
require("../src/content/dom-utils.js");

global.requestAnimationFrame = (callback) => setImmediate(callback);
global.cancelAnimationFrame = (id) => clearImmediate(id);
