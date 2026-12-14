(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants;
  const domUtils = root.QuietTubeDomUtils;

  class SkipHandler {
    constructor(isAdActive = () => false, onSkipClicked = () => {}) {
      this.isAdActive = isAdActive;
      this.onSkipClicked = onSkipClicked;
      this.observer = null;
      this.player = null;
      this.running = false;
      this.pendingFrame = null;
      this.retryTimer = null;
      this.clickedThisAd = false;
      this.clickedButtons = new WeakSet();
      this.lastClickedButton = null;
    }

    start() {
      const currentPlayer = domUtils.findPlayer();
      if (this.running && this.player === currentPlayer && this.isAdActive()) {
        this.check();
        this.scheduleRetry();
        return;
      }
      this.pause();
      this.running = Boolean(this.isAdActive());
      if (!this.running) return;
      this.player = currentPlayer;
      if (this.player) this.installObserver();
      this.check();
      this.scheduleRetry();
    }

    installObserver() {
      if (!this.player) return;
      if (this.observer) this.observer.disconnect();
      this.observer = new MutationObserver(() => this.scheduleCheck());
      this.observer.observe(this.player, {
        attributes: true,
        attributeFilter: ["class", "style", "disabled", "aria-disabled", "aria-label", "hidden"],
        childList: true,
        subtree: true
      });
    }

    scheduleRetry() {
      if (!this.running || this.retryTimer !== null) return;
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        if (!this.running || !this.isAdActive()) return;
        const currentPlayer = domUtils.findPlayer();
        if (currentPlayer !== this.player) {
          this.player = currentPlayer;
          if (this.player) this.installObserver();
          else if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
          }
        }
        this.check();
        this.scheduleRetry();
      }, 500);
    }

    scheduleCheck() {
      if (!this.running || this.pendingFrame !== null) return;
      this.pendingFrame = requestAnimationFrame(() => {
        this.pendingFrame = null;
        this.check();
      });
    }

    findButton() {
      if (!this.isAdActive()) return null;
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
      if (!this.running || !this.isAdActive()) return false;
      const button = this.findButton();
      if (!button || this.clickedButtons.has(button) || typeof button.click !== "function") return false;
      if (this.lastClickedButton
        && button !== this.lastClickedButton
        && (!this.lastClickedButton.isConnected || this.lastClickedButton !== button)) {
        this.beginAd();
      }
      this.clickedButtons.add(button);
      this.clickedThisAd = true;
      this.lastClickedButton = button;
      button.click();
      this.onSkipClicked();
      return true;
    }

    stop() {
      this.pause();
      this.beginAd();
    }

    beginAd() {
      this.clickedThisAd = false;
      this.clickedButtons = new WeakSet();
      this.lastClickedButton = null;
    }

    pause() {
      this.running = false;
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
      if (this.pendingFrame !== null) {
        cancelAnimationFrame(this.pendingFrame);
        this.pendingFrame = null;
      }
      if (this.retryTimer !== null) {
        clearTimeout(this.retryTimer);
        this.retryTimer = null;
      }
      this.player = null;
    }
  }

  root.QuietTubeSkipHandler = SkipHandler;
  if (typeof module !== "undefined" && module.exports) module.exports = SkipHandler;
})(typeof globalThis !== "undefined" ? globalThis : this);
