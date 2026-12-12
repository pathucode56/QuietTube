(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants;
  const domUtils = root.QuietTubeDomUtils;
  const logger = root.QuietTubeLogger;

  class AdController {
    constructor() {
      this.settings = null;
      this.state = constants.STATES.IDLE;
      this.detector = null;
      this.audio = null;
      this.skip = null;
      this.navigation = null;
      this.running = false;
      this.resetTimer = null;
    }

    setComponents(detector, audio, skip, navigation) {
      this.detector = detector;
      this.audio = audio;
      this.skip = skip;
      this.navigation = navigation;
    }

    async start(settings) {
      this.settings = settings;
      logger.setEnabled(settings.showDebugLogs);
      if (!settings.enabled) {
        this.stop();
        return;
      }
      if (this.running) return;
      this.running = true;
      this.state = constants.STATES.IDLE;
      this.detector.start();
      this.navigation.start();
    }

    stop() {
      this.running = false;
      this.detector?.stop();
      this.skip?.stop();
      this.navigation?.stop();
      if (this.resetTimer) {
        clearTimeout(this.resetTimer);
        this.resetTimer = null;
      }
      this.restoreAudio();
      this.state = constants.STATES.IDLE;
    }

    updateSettings(settings) {
      this.settings = settings;
      logger.setEnabled(settings.showDebugLogs);
      if (settings.enabled) {
        if (!this.running) this.start(settings);
      } else {
        this.stop();
      }
    }

    onAdState(adDetected) {
      if (!this.running) return;
      if (adDetected) {
        this.state = constants.STATES.AD_DETECTED;
        if (this.settings.autoMute) {
          const video = domUtils.findVideo(domUtils.findPlayer());
          if (video) {
            this.audio.captureAndMute(video);
            this.state = constants.STATES.AD_MUTED;
          }
        }
        if (this.settings.autoSkip) {
          this.state = constants.STATES.WAITING_FOR_SKIP;
          this.skip.start();
        }
      } else {
        this.endAd();
      }
    }

    endAd() {
      if (this.state === constants.STATES.NORMAL_VIDEO || this.state === constants.STATES.IDLE) return;
      this.skip?.stop();
      this.state = constants.STATES.AD_ENDED;
      if (this.settings.restoreAudio) {
        this.state = constants.STATES.RESTORING_AUDIO;
        this.restoreAudio();
      }
      this.state = constants.STATES.NORMAL_VIDEO;
    }

    restoreAudio() {
      const video = domUtils.findVideo(domUtils.findPlayer());
      this.audio?.restore(video);
    }

    resetForNavigation() {
      if (!this.running) return;
      this.skip?.stop();
      this.restoreAudio();
      this.audio?.reset();
      this.state = constants.STATES.IDLE;
      this.detector.resetForNavigation();
    }

    getStatus() {
      const player = domUtils.findPlayer();
      let playerState = "unavailable";
      if (player) {
        playerState = this.detector?.adActive ? "ad detected" : "normal video";
      }
      if (!this.running) playerState = "unavailable";
      return {
        enabled: Boolean(this.settings?.enabled),
        youTubeTab: Boolean(player),
        playerState,
        state: this.state
      };
    }
  }

  root.QuietTubeAdController = AdController;
  if (typeof module !== "undefined" && module.exports) module.exports = AdController;
})(typeof globalThis !== "undefined" ? globalThis : this);
