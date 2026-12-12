(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants;
  const domUtils = root.QuietTubeDomUtils;
  const logger = root.QuietTubeLogger;

  class AdDetector {
    constructor(onStateChange) {
      this.onStateChange = onStateChange;
      this.observer = null;
      this.player = null;
      this.adActive = false;
      this.pendingFrame = null;
    }

    detect(player = domUtils.findPlayer()) {
      if (!player) return { ad: false, ambiguous: true };

      const strongClass = constants.SELECTORS.adStateClasses.some((name) => {
        if (name === "ad-ui-hidden") return false;
        return player.classList.contains(name);
      });
      const hasAdAttribute = player.getAttribute("data-ad-status") === "present"
        || player.getAttribute("data-ad-showing") === "true";

      let visibleAdModule = false;
      for (const selector of constants.SELECTORS.adModule) {
        const element = player.querySelector(selector);
        if (element && domUtils.isVisible(element)) {
          visibleAdModule = true;
          break;
        }
      }

      const ad = Boolean(strongClass || hasAdAttribute || visibleAdModule);
      return { ad, ambiguous: !strongClass && !hasAdAttribute && !visibleAdModule };
    }

    start() {
      this.stop();
      this.player = domUtils.findPlayer();
      if (!this.player) {
        this.pendingFrame = requestAnimationFrame(() => {
          this.pendingFrame = null;
          this.player = domUtils.findPlayer();
          if (this.player) {
            this.installObserver();
            this.evaluate();
          }
        });
        return;
      }
      this.installObserver();
      this.evaluate();
    }

    installObserver() {
      this.observer = new MutationObserver(() => this.scheduleEvaluation());
      this.observer.observe(this.player, {
        attributes: true,
        attributeFilter: ["class", "data-ad-status", "data-ad-showing", "aria-hidden", "style"],
        childList: true,
        subtree: true
      });
    }

    scheduleEvaluation() {
      if (this.pendingFrame !== null) return;
      this.pendingFrame = requestAnimationFrame(() => {
        this.pendingFrame = null;
        this.evaluate();
      });
    }

    evaluate() {
      const player = domUtils.findPlayer();
      if (!player) {
        this.setAdState(false);
        return;
      }
      if (player !== this.player) {
        this.player = player;
        this.stopObserver();
        this.installObserver();
      }
      const result = this.detect(player);
      this.setAdState(result.ad);
    }

    setAdState(nextState) {
      if (nextState === this.adActive) return;
      this.adActive = nextState;
      logger.debug(nextState ? "Advertisement state detected" : "Advertisement state ended");
      this.onStateChange(nextState);
    }

    stopObserver() {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
    }

    stop() {
      this.stopObserver();
      if (this.pendingFrame !== null) {
        cancelAnimationFrame(this.pendingFrame);
        this.pendingFrame = null;
      }
      this.player = null;
      this.adActive = false;
    }

    resetForNavigation() {
      this.stop();
      this.start();
    }
  }

  root.QuietTubeAdDetector = AdDetector;
  if (typeof module !== "undefined" && module.exports) module.exports = AdDetector;
})(typeof globalThis !== "undefined" ? globalThis : this);
