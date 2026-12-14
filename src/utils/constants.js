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
        "#movie_player",
        ".html5-video-player"
      ],
      playerHost: [
        "ytd-player",
        "#player-container-inner"
      ],
      adStateClasses: [
        "ad-showing",
        "ad-interrupting"
      ],
      skipButtons: [
        "button.ytp-ad-skip-button",
        ".ytp-ad-skip-button",
        "button.ytp-ad-skip-button-modern",
        ".ytp-ad-skip-button-modern",
        "button.ytp-skip-ad-button",
        ".ytp-skip-ad-button",
        "button.ytp-ad-skip-button-slot",
        ".ytp-ad-skip-button-slot"
      ],
      video: ["video.html5-main-video", "video"]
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
