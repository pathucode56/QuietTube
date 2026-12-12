(function (root) {
  "use strict";

  class AudioManager {
    constructor() {
      this.baseline = null;
      this.video = null;
      this.lastObservedMuted = null;
      this.userChangedMute = false;
      this.onVolumeChange = null;
    }

    captureAndMute(video) {
      if (!video) return false;
      if (this.baseline && this.video === video) return true;
      if (this.baseline) this.restore();

      this.baseline = {
        muted: Boolean(video.muted),
        volume: typeof video.volume === "number" ? video.volume : 1
      };
      this.video = video;
      this.lastObservedMuted = Boolean(video.muted);
      this.userChangedMute = false;
      this.onVolumeChange = () => {
        const currentMuted = Boolean(video.muted);
        if (currentMuted !== this.lastObservedMuted) this.userChangedMute = true;
        this.lastObservedMuted = currentMuted;
      };
      video.addEventListener?.("volumechange", this.onVolumeChange);

      if (!video.muted) {
        this.lastObservedMuted = true;
        video.muted = true;
      }
      return true;
    }

    restore() {
      if (!this.baseline) return false;
      const managedVideo = this.video;
      if (managedVideo && this.onVolumeChange) {
        managedVideo.removeEventListener?.("volumechange", this.onVolumeChange);
      }
      if (managedVideo && !this.userChangedMute && Boolean(managedVideo.muted) !== this.baseline.muted) {
        managedVideo.muted = this.baseline.muted;
      }

      this.baseline = null;
      this.video = null;
      this.lastObservedMuted = null;
      this.userChangedMute = false;
      this.onVolumeChange = null;
      return true;
    }

    reset() {
      if (this.baseline) this.restore();
      this.baseline = null;
    }

    discard() {
      if (this.video && this.onVolumeChange) {
        this.video.removeEventListener?.("volumechange", this.onVolumeChange);
      }
      this.baseline = null;
      this.video = null;
      this.lastObservedMuted = null;
      this.userChangedMute = false;
      this.onVolumeChange = null;
    }

    getSnapshot(video) {
      return {
        baseline: this.baseline ? { ...this.baseline } : null,
        currentlyMuted: Boolean(video?.muted),
        volume: typeof video?.volume === "number" ? video.volume : null,
        userChangedMute: this.userChangedMute
      };
    }
  }

  root.QuietTubeAudioManager = AudioManager;
  if (typeof module !== "undefined" && module.exports) module.exports = AudioManager;
})(typeof globalThis !== "undefined" ? globalThis : this);
