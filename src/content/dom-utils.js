(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants;

  function firstExisting(selectors, rootNode) {
    for (const selector of selectors || []) {
      const found = (rootNode || document).querySelector(selector);
      if (found) return found;
    }
    return null;
  }

  function findPlayer() {
    const activePlayer = firstExisting(constants.SELECTORS.player, document);
    if (activePlayer) return activePlayer;
    const host = findPlayerHost();
    return host && host.matches && host.matches("ytd-player") ? host.querySelector("#movie_player, .html5-video-player") : null;
  }

  function findPlayerHost() {
    return firstExisting(constants.SELECTORS.playerHost, document);
  }

  function findVideo(player) {
    if (!player) return null;
    return firstExisting(constants.SELECTORS.video, player);
  }

  function isVisible(element) {
    if (!element || !element.isConnected) return false;
    const view = element.ownerDocument?.defaultView;
    if (!view) return false;
    const style = view.getComputedStyle(element);
    if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isEnabled(element) {
    if (!element) return false;
    if (element.disabled || element.getAttribute("aria-disabled") === "true") return false;
    if (element.getAttribute("aria-hidden") === "true") return false;
    if (element.classList?.contains("ytp-ad-skip-button-disabled")) return false;
    if (element.matches && element.matches(":disabled")) return false;
    if (element.hasAttribute("hidden")) return false;
    return true;
  }

  const DomUtils = { firstExisting, findPlayer, findPlayerHost, findVideo, isVisible, isEnabled };
  root.QuietTubeDomUtils = DomUtils;
  if (typeof module !== "undefined" && module.exports) module.exports = DomUtils;
})(typeof globalThis !== "undefined" ? globalThis : this);
