(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants;
  const domUtils = root.QuietTubeDomUtils;

  class SkipHandler {
    constructor() {
      this.observer = null;
      this.player = null;
      this.running = false;
      this.pendingFrame = null;
      this.clickedElements = new WeakSet();
    }

    start() {
      this.stop();
      this.running = true;
      this.player = domUtils.findPlayer();
      if (!this.player) return;
      this.observer = new MutationObserver(() => this.scheduleCheck());
      this.observer.observe(this.player, {
        attributes: true,
        attributeFilter: ["class", "style", "disabled", "aria-disabled", "aria-label", "hidden"],
        childList: true,
        subtree: true
      });
      this.check();
    }

    scheduleCheck() {
      if (!this.running || this.pendingFrame !== null) return;
      this.pendingFrame = requestAnimationFrame(() => {
        this.pendingFrame = null;
        this.check();
      });
    }

    findButton() {
      const player = domUtils.findPlayer();
      if (!player) return null;
      for (const selector of constants.SELECTORS.skipButtons) {
        const candidates = player.querySelectorAll(selector);
        for (const candidate of candidates) {
          if (domUtils.isVisible(candidate) && domUtils.isEnabled(candidate)) return candidate;
        }
      }
      return null;
    }

    check() {
      if (!this.running) return false;
      const button = this.findButton();
      if (!button || this.clickedElements.has(button)) return false;
      this.clickedElements.add(button);
      button.click();
      return true;
    }

    stop() {
      this.running = false;
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
      if (this.pendingFrame !== null) {
        cancelAnimationFrame(this.pendingFrame);
        this.pendingFrame = null;
      }
      this.player = null;
    }
  }

  root.QuietTubeSkipHandler = SkipHandler;
  if (typeof module !== "undefined" && module.exports) module.exports = SkipHandler;
})(typeof globalThis !== "undefined" ? globalThis : this);
