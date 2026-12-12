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
    return firstExisting(constants.SELECTORS.player, document);
  }

  function findVideo(player) {
    const local = firstExisting(constants.SELECTORS.video, player);
    return local || document.querySelector("video");
  }

  function isVisible(element) {
    if (!element || !element.isConnected) return false;
    const style = element.ownerDocument.defaultView.getComputedStyle(element);
    if (style.visibility === "hidden" || style.display === "none") return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isEnabled(element) {
    if (!element) return false;
    if (element.disabled || element.getAttribute("aria-disabled") === "true") return false;
    if (element.hasAttribute("hidden")) return false;
    return true;
  }

  const DomUtils = { firstExisting, findPlayer, findVideo, isVisible, isEnabled };
  root.QuietTubeDomUtils = DomUtils;
  if (typeof module !== "undefined" && module.exports) module.exports = DomUtils;
})(typeof globalThis !== "undefined" ? globalThis : this);
