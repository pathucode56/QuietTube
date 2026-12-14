(function (root) {
  "use strict";

  class AudioManager {
    constructor() {
      this.baseline = null;
      this.video = null;
      this.lastObservedMuted = null;
      this.lastObservedVolume = null;
      this.userChangedMute = false;
      this.userChangedVolume = false;
      this.onVolumeChange = null;
    }

    captureAndMute(video) {
      if (!video) return false;
      if (this.baseline && this.video === video) {
        if (Boolean(video.muted) !== this.lastObservedMuted) this.userChangedMute = true;
        const observedVolume = typeof video.volume === "number" ? video.volume : null;
        if (observedVolume !== null && observedVolume !== this.lastObservedVolume) this.userChangedVolume = true;
        this.lastObservedMuted = Boolean(video.muted);
        if (observedVolume !== null) this.lastObservedVolume = observedVolume;
        if (!video.muted && !this.userChangedMute) {
          this.lastObservedMuted = true;
          video.muted = true;
        }
        return true;
      }

      if (this.baseline && this.video && this.video !== video) {
        const previousVideo = this.video;
        if (this.onVolumeChange) previousVideo.removeEventListener?.("volumechange", this.onVolumeChange);
        if (Boolean(previousVideo.muted) !== this.lastObservedMuted) this.userChangedMute = true;
        const previousVolume = typeof previousVideo.volume === "number" ? previousVideo.volume : null;
        if (previousVolume !== null && previousVolume !== this.lastObservedVolume) this.userChangedVolume = true;
        if (!this.userChangedMute && Boolean(previousVideo.muted) !== this.baseline.muted) {
          previousVideo.muted = this.baseline.muted;
        }
      } else if (!this.baseline) {
        this.baseline = {
          muted: Boolean(video.muted),
          volume: typeof video.volume === "number" ? video.volume : 1
        };
        this.userChangedMute = false;
        this.userChangedVolume = false;
      }

      this.video = video;
      this.lastObservedMuted = Boolean(video.muted);
      this.lastObservedVolume = typeof video.volume === "number" ? video.volume : 1;
      this.onVolumeChange = () => {
        const currentMuted = Boolean(video.muted);
        if (currentMuted !== this.lastObservedMuted) this.userChangedMute = true;
        this.lastObservedMuted = currentMuted;
        const currentVolume = typeof video.volume === "number" ? video.volume : null;
        if (currentVolume !== null && currentVolume !== this.lastObservedVolume) this.userChangedVolume = true;
        if (currentVolume !== null) this.lastObservedVolume = currentVolume;
      };
      video.addEventListener?.("volumechange", this.onVolumeChange);

      if (!video.muted && !this.userChangedMute) {
        this.lastObservedMuted = true;
        video.muted = true;
      }
      return true;
    }

    restore() {
      if (!this.baseline) return false;
      const managedVideo = this.video;
      if (Boolean(managedVideo?.muted) !== this.lastObservedMuted) this.userChangedMute = true;
      const currentVolume = typeof managedVideo?.volume === "number" ? managedVideo.volume : null;
      if (currentVolume !== null && currentVolume !== this.lastObservedVolume) this.userChangedVolume = true;
      if (managedVideo && this.onVolumeChange) {
        managedVideo.removeEventListener?.("volumechange", this.onVolumeChange);
      }
      if (managedVideo && !this.userChangedMute && Boolean(managedVideo.muted) !== this.baseline.muted) {
        managedVideo.muted = this.baseline.muted;
      }
      if (managedVideo && !this.userChangedVolume
        && typeof managedVideo.volume === "number"
        && managedVideo.volume !== this.baseline.volume) {
        managedVideo.volume = this.baseline.volume;
      }

      this.baseline = null;
      this.video = null;
      this.lastObservedMuted = null;
      this.lastObservedVolume = null;
      this.userChangedMute = false;
      this.userChangedVolume = false;
      this.onVolumeChange = null;
      return true;
    }

    reset() {
      if (this.baseline) this.restore();
      this.baseline = null;
      this.video = null;
      this.lastObservedMuted = null;
      this.lastObservedVolume = null;
      this.userChangedMute = false;
      this.userChangedVolume = false;
      this.onVolumeChange = null;
    }

    discard() {
      if (this.video && this.onVolumeChange) {
        this.video.removeEventListener?.("volumechange", this.onVolumeChange);
      }
      this.baseline = null;
      this.video = null;
      this.lastObservedMuted = null;
      this.lastObservedVolume = null;
      this.userChangedMute = false;
      this.userChangedVolume = false;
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
