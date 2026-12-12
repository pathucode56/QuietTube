(function (root) {
  "use strict";

  class NavigationHandler {
    constructor(onNavigation) {
      this.onNavigation = onNavigation;
      this.lastUrl = location.href;
      this.listeners = [];
      this.navigating = false;
    }

    start() {
      this.stop();
      const onStart = () => {
        if (this.navigating) return;
        this.navigating = true;
        this.lastUrl = location.href;
        this.onNavigation("start");
      };
      const onFinish = () => {
        const url = location.href;
        if (!this.navigating && url === this.lastUrl) return;
        this.lastUrl = location.href;
        const phase = this.navigating ? "finish" : "change";
        this.navigating = false;
        this.onNavigation(phase);
      };
      const onPopState = () => {
        if (location.href === this.lastUrl) return;
        this.lastUrl = location.href;
        this.navigating = false;
        this.onNavigation("change");
      };

      for (const target of [window, document]) {
        target.addEventListener("yt-navigate-start", onStart);
        target.addEventListener("yt-navigate-finish", onFinish);
        this.listeners.push(
          [target, "yt-navigate-start", onStart],
          [target, "yt-navigate-finish", onFinish]
        );
      }
      window.addEventListener("popstate", onPopState);
      window.addEventListener("hashchange", onPopState);
      this.listeners.push(
        [window, "popstate", onPopState],
        [window, "hashchange", onPopState]
      );
      this.navigating = false;
    }

    stop() {
      for (const [target, eventName, listener] of this.listeners) {
        target.removeEventListener(eventName, listener);
      }
      this.listeners = [];
      this.navigating = false;
    }

    reset() {
      this.lastUrl = location.href;
    }
  }

  root.QuietTubeNavigationHandler = NavigationHandler;
  if (typeof module !== "undefined" && module.exports) module.exports = NavigationHandler;
})(typeof globalThis !== "undefined" ? globalThis : this);
