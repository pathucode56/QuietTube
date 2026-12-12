(function (root) {
  "use strict";

  class Logger {
    constructor() {
      this.enabled = false;
    }
    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
    }
    debug(...args) {
      if (this.enabled) console.debug("[QuietTube]", ...args);
    }
    warn(...args) {
      if (this.enabled) console.warn("[QuietTube]", ...args);
    }
    error(...args) {
      console.error("[QuietTube]", ...args);
    }
  }

  const logger = new Logger();
  root.QuietTubeLogger = logger;
  if (typeof module !== "undefined" && module.exports) module.exports = logger;
})(typeof globalThis !== "undefined" ? globalThis : this);
