(function (root) {
  "use strict";

  const domUtils = root.QuietTubeDomUtils;

  class AudioManager {
    constructor() {
      this.baseline = null;
      this.extensionMuted = false;
      this.extensionVolume = null;
    }

    captureAndMute(video) {
      if (!video) return false;
      if (this.baseline) return this.extensionMuted;

      this.baseline = {
        muted: Boolean(video.muted),
        volume: typeof video.volume === "number" ? video.volume : 1
      };

      if (!video.muted) {
        video.muted = true;
        this.extensionMuted = true;
      } else {
        this.extensionMuted = false;
      }
      if (typeof video.volume === "number" && video.volume > 0) {
        this.extensionVolume = video.volume;
        video.volume = 0;
      }
      return true;
    }

    restore(video) {
      if (!this.baseline) return false;

      if (this.extensionMuted) {
        if (Boolean(video?.muted) === true) video.muted = this.baseline.muted;
      }
      if (this.extensionVolume !== null && typeof video?.volume === "number") {
        if (video.volume === 0) {
          video.volume = this.extensionVolume;
        }
      }

      this.baseline = null;
      this.extensionMuted = false;
      this.extensionVolume = null;
      return true;
    }

    reset(video) {
      let resolvedVideo = video || null;
      if (!resolvedVideo && typeof document !== "undefined" && domUtils?.findVideo) {
        try {
          resolvedVideo = domUtils.findVideo(domUtils.findPlayer());
        } catch (_) {}
      }
      if (this.baseline) this.restore(resolvedVideo);
      this.baseline = null;
      this.extensionMuted = false;
      this.extensionVolume = null;
    }

    getSnapshot(video) {
      return {
        baseline: this.baseline ? { ...this.baseline } : null,
        currentlyMuted: Boolean(video?.muted),
        volume: typeof video?.volume === "number" ? video.volume : null
      };
    }
  }

  root.QuietTubeAudioManager = AudioManager;
  if (typeof module !== "undefined" && module.exports) module.exports = AudioManager;
})(typeof globalThis !== "undefined" ? globalThis : this);
