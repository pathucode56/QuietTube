(function (root) {
  "use strict";

  class NavigationHandler {
    constructor(onNavigation) {
      this.onNavigation = onNavigation;
      this.lastUrl = location.href;
      this.listeners = [];
    }

    start() {
      this.stop();
      const checkUrl = () => {
        if (location.href !== this.lastUrl) {
          this.lastUrl = location.href;
          this.onNavigation();
        }
      };
      const onNavigate = () => {
        this.lastUrl = location.href;
        this.onNavigation();
      };

      window.addEventListener("yt-navigate-start", onNavigate);
      window.addEventListener("yt-navigate-finish", onNavigate);
      window.addEventListener("popstate", onNavigate);
      this.listeners.push(
        ["yt-navigate-start", onNavigate],
        ["yt-navigate-finish", onNavigate],
        ["popstate", onNavigate]
      );
      this.urlObserver = new MutationObserver(checkUrl);
      this.urlObserver.observe(document, { subtree: true, childList: true });
      this.lastUrl = location.href;
    }

    stop() {
      for (const [eventName, listener] of this.listeners) {
        window.removeEventListener(eventName, listener);
      }
      this.listeners = [];
      if (this.urlObserver) {
        this.urlObserver.disconnect();
        this.urlObserver = null;
      }
    }

    reset() {
      this.lastUrl = location.href;
    }
  }

  root.QuietTubeNavigationHandler = NavigationHandler;
  if (typeof module !== "undefined" && module.exports) module.exports = NavigationHandler;
})(typeof globalThis !== "undefined" ? globalThis : this);
