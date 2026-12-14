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
      this.settingsRevision = 0;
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
      this.settingsRevision += 1;
      this.settings = settings;
      logger.setEnabled(settings.showDebugLogs);
      if (settings.enabled) {
        if (!this.running) this.start(settings);
        else if (this.detector.adActive) this.applyAdFeatures();
      } else {
        this.stop();
      }
    }

    onAdState(adDetected) {
      if (!this.running) return;
      if (adDetected) {
        this.state = constants.STATES.AD_DETECTED;
        this.skip?.beginAd();
        this.applyAdFeatures();
      } else {
        this.endAd();
      }
    }

    applyAdFeatures() {
      if (!this.running || !this.detector?.adActive) return;
      const video = domUtils.findVideo(domUtils.findPlayer());
      if (this.settings.autoMute && video) {
        this.audio.captureAndMute(video);
        this.state = constants.STATES.AD_MUTED;
      } else {
        this.audio.reset();
      }
      if (this.settings.autoSkip) {
        this.state = this.skip.clickedThisAd
          ? constants.STATES.SKIP_CLICKED
          : constants.STATES.WAITING_FOR_SKIP;
        this.skip.start();
      } else {
        this.skip.pause();
      }
    }

    onSkipClicked() {
      if (this.running && this.detector?.adActive) this.state = constants.STATES.SKIP_CLICKED;
    }

    onAdSegmentChange() {
      if (!this.running || !this.detector?.adActive) return;
      this.skip?.beginAd();
      this.applyAdFeatures();
    }

    onPlayerChange() {
      if (this.detector?.adActive) {
        this.skip?.beginAd();
        this.applyAdFeatures();
      }
    }

    onNavigation(phase) {
      if (phase === "start") {
        this.skip?.stop();
        this.detector?.stop();
        this.audio?.reset();
        this.state = constants.STATES.IDLE;
        return;
      }
      if (!this.running) return;
      this.skip?.stop();
      this.detector?.stop();
      this.audio?.reset();
      this.state = constants.STATES.IDLE;
      this.detector?.start();
    }

    endAd() {
      if (this.state === constants.STATES.NORMAL_VIDEO || this.state === constants.STATES.IDLE) return;
      this.skip?.stop();
      this.state = constants.STATES.AD_ENDED;
      if (this.settings.restoreAudio) {
        this.state = constants.STATES.RESTORING_AUDIO;
        this.restoreAudio();
      } else {
        this.audio?.discard();
      }
      this.state = constants.STATES.NORMAL_VIDEO;
    }

    restoreAudio() {
      this.audio?.restore();
    }

    resetForNavigation() {
      this.onNavigation("change");
    }

    getStatus() {
      const player = domUtils.findPlayer();
      const playerState = !player
        ? "unavailable"
        : this.detector?.detect(player).ad ? "ad detected" : "normal video";
      return {
        enabled: Boolean(this.settings?.enabled),
        youTubeTab: true,
        playerAvailable: Boolean(player),
        monitoring: this.running,
        playerState,
        state: this.state
      };
    }
  }

  root.QuietTubeAdController = AdController;
  if (typeof module !== "undefined" && module.exports) module.exports = AdController;
})(typeof globalThis !== "undefined" ? globalThis : this);
