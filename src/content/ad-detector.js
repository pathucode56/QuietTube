(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants;
  const domUtils = root.QuietTubeDomUtils;
  const logger = root.QuietTubeLogger;

  class AdDetector {
    constructor(onStateChange, options = {}) {
      this.onStateChange = onStateChange;
      this.observer = null;
      this.hostObserver = null;
      this.hostParentObserver = null;
      this.parentObserver = null;
      this.documentObserver = null;
      this.player = null;
      this.host = null;
      this.adActive = false;
      this.missingSince = null;
      this.lastAdSegmentSignature = null;
      this.lastEvaluatedPlayer = null;
      this.lastEvaluatedVideo = null;
      this.pendingFrame = null;
      this.retryTimer = null;
      this.lastAdSegmentSignature = null;
      this.onAdSegmentChange = null;
      this.missingSince = null;
      this.missingPlayerTimeout = typeof options.missingPlayerTimeout === "number"
        ? options.missingPlayerTimeout
        : 3000;
    }

    detect(player = domUtils.findPlayer()) {
      if (!player) return { ad: false, ambiguous: true };

      const hasClassState = constants.SELECTORS.adStateClasses.some((name) => player.classList.contains(name));
      const status = player.getAttribute("data-ad-status");
      const hasAdAttribute = player.getAttribute("data-ad-showing") === "true"
        || status === "present"
        || status === "playing";
      const ad = Boolean(hasClassState || hasAdAttribute);
      return { ad, ambiguous: !ad };
    }

    getAdSegmentSignature(player, video) {
      const identityAttributes = ["data-ad-break-id", "data-ad-creative-id", "data-ad-id"];
      const identity = identityAttributes
        .map((name) => player.getAttribute(name) || "")
        .join("|");
      const source = typeof video?.currentSrc === "string" && video.currentSrc
        ? video.currentSrc
        : typeof video?.src === "string"
          ? video.src
          : "";
      return [identity, source].join("|");
    }

    start() {
      this.stop();
      this.host = domUtils.findPlayerHost();
      this.player = domUtils.findPlayer();
      if (this.host) this.installHostObserver();
      if (this.player) this.installObserver();
      this.installDocumentObserver();
      this.evaluate();
      this.scheduleRetry();
    }

    installHostObserver() {
      if (!this.host) return;
      this.hostObserver = new MutationObserver(() => this.scheduleEvaluation());
      this.hostObserver.observe(this.host, { childList: true });
    }

    installHostParentObserver() {
      if (!this.host?.parentNode) return;
      this.hostParentObserver = new MutationObserver(() => this.scheduleEvaluation());
      this.hostParentObserver.observe(this.host.parentNode, { childList: true });
    }

    installParentObserver() {
      if (!this.player?.parentNode || this.player.parentNode === this.host) return;
      this.parentObserver = new MutationObserver(() => this.scheduleEvaluation());
      this.parentObserver.observe(this.player.parentNode, { childList: true });
    }

    installDocumentObserver() {
      if (typeof document === "undefined" || !document?.body) return;
      if (this.documentObserver) this.documentObserver.disconnect();
      this.documentObserver = new MutationObserver(() => this.scheduleEvaluation());
      this.documentObserver.observe(document.body, { childList: true, subtree: true });
    }

    scheduleRetry() {
      if (this.retryTimer !== null) return;
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        this.evaluate();
        this.scheduleRetry();
      }, 500);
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
      const host = domUtils.findPlayerHost();
      if (host !== this.host) {
        this.stopHostObserver();
        this.stopHostParentObserver();
        this.host = host;
        this.installHostObserver();
        this.installHostParentObserver();
      } else if (!this.hostParentObserver) {
        this.installHostParentObserver();
      }

      const player = domUtils.findPlayer();
      if (!player) {
        this.stopObserver();
        this.stopParentObserver();
        this.player = null;
        if (this.adActive) {
          if (this.missingSince === null) this.missingSince = Date.now();
          if (Date.now() - this.missingSince >= this.missingPlayerTimeout) {
            this.missingSince = null;
            this.lastAdSegmentSignature = null;
            this.setAdState(false);
          }
        }
        return;
      }
      this.missingSince = null;
      if (player !== this.player) {
        this.player = player;
        this.stopObserver();
        this.installObserver();
        this.stopParentObserver();
        this.installParentObserver();
      } else if (!this.parentObserver) {
        this.installParentObserver();
      }
      const result = this.detect(player);
      this.setAdState(result.ad);
      const video = domUtils.findVideo(player);
      if (result.ad) {
        const segmentSignature = this.getAdSegmentSignature(player, video);
        if (this.lastAdSegmentSignature === null) {
          this.lastAdSegmentSignature = segmentSignature;
        } else if (segmentSignature !== this.lastAdSegmentSignature) {
          this.lastAdSegmentSignature = segmentSignature;
          logger.debug("Advertisement segment changed");
          this.onAdSegmentChange?.(segmentSignature);
        }
      } else {
        this.lastAdSegmentSignature = null;
      }
      if (player !== this.lastEvaluatedPlayer || video !== this.lastEvaluatedVideo) {
        const notifyPlayerChange = this.lastEvaluatedPlayer !== null;
        this.lastEvaluatedPlayer = player;
        this.lastEvaluatedVideo = video;
        if (notifyPlayerChange) this.onPlayerChange?.(player);
      }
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

    stopParentObserver() {
      if (this.parentObserver) {
        this.parentObserver.disconnect();
        this.parentObserver = null;
      }
    }

    stop() {
      this.stopObserver();
      this.stopParentObserver();
      if (this.documentObserver) {
        this.documentObserver.disconnect();
        this.documentObserver = null;
      }
      if (this.hostObserver) {
        this.hostObserver.disconnect();
        this.hostObserver = null;
      }
      this.stopHostParentObserver();
      if (this.pendingFrame !== null) {
        cancelAnimationFrame(this.pendingFrame);
        this.pendingFrame = null;
      }
      if (this.retryTimer !== null) {
        clearTimeout(this.retryTimer);
        this.retryTimer = null;
      }
      this.player = null;
      this.lastEvaluatedPlayer = null;
      this.lastEvaluatedVideo = null;
      this.host = null;
      this.adActive = false;
      this.missingSince = null;
      this.lastAdSegmentSignature = null;
    }

    resetForNavigation() {
      this.stop();
      this.start();
    }

    stopHostObserver() {
      if (this.hostObserver) {
        this.hostObserver.disconnect();
        this.hostObserver = null;
      }
    }

    stopHostParentObserver() {
      if (this.hostParentObserver) {
        this.hostParentObserver.disconnect();
        this.hostParentObserver = null;
      }
    }
  }

  root.QuietTubeAdDetector = AdDetector;
  if (typeof module !== "undefined" && module.exports) module.exports = AdDetector;
})(typeof globalThis !== "undefined" ? globalThis : this);
