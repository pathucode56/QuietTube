(function (root) {
  "use strict";

  const QuietTubeConstants = {
    STORAGE_KEY: "quiettube_settings",
    DEFAULT_SETTINGS: Object.freeze({
      enabled: true,
      autoMute: true,
      autoSkip: true,
      restoreAudio: true,
      showDebugLogs: false,
      notifications: "none"
    }),
    STATES: Object.freeze({
      IDLE: "IDLE",
      NORMAL_VIDEO: "NORMAL_VIDEO",
      AD_DETECTED: "AD_DETECTED",
      AD_MUTED: "AD_MUTED",
      WAITING_FOR_SKIP: "WAITING_FOR_SKIP",
      SKIP_CLICKED: "SKIP_CLICKED",
      AD_ENDED: "AD_ENDED",
      RESTORING_AUDIO: "RESTORING_AUDIO",
      ERROR: "ERROR"
    }),
    SELECTORS: Object.freeze({
      player: [
        "ytd-player",
        "#movie_player",
        ".html5-video-player",
        "#ytd-player"
      ],
      adModule: [
        ".video-ads",
        ".ytp-ad-module",
        ".ytp-ad-player-overlay",
        "[data-ad-type]",
        ".ytp-ad-text",
        ".ytp-ad-message-container"
      ],
      adStateClasses: [
        "ad-showing",
        "ad-interrupting",
        "ad-created",
        "ad-playing",
        "ad-preview",
        "ad-ui-hidden"
      ],
      skipButtons: [
        ".ytp-ad-skip-button",
        ".ytp-ad-skip-button-modern",
        ".ytp-skip-ad-button",
        "button.ytp-ad-skip-button",
        "[data-announce='Skip ad']",
        "[aria-label*='Skip ad' i]",
        "[aria-label*='Skip Ad' i]",
        "[aria-label*='Überspring' i]",
        "[aria-label*='Saltar' i]",
        "[aria-label*='Passer' i]"
      ],
      video: ["video.html5-main-video", "#movie_player video", "video"]
    }),
    MESSAGES: Object.freeze({
      GET_STATUS: "quiettube:get-status",
      SET_ENABLED: "quiettube:set-enabled",
      SETTINGS_CHANGED: "quiettube:settings-changed",
      RESET: "quiettube:reset"
    })
  };

  root.QuietTubeConstants = QuietTubeConstants;
  if (typeof module !== "undefined" && module.exports) module.exports = QuietTubeConstants;
})(typeof globalThis !== "undefined" ? globalThis : this);
