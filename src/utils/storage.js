(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants || (typeof module !== "undefined" ? module.exports : null);
  const STORAGE_KEY = constants ? constants.STORAGE_KEY : "quiettube_settings";
  const DEFAULT_SETTINGS = constants ? constants.DEFAULT_SETTINGS : {
    enabled: true, autoMute: true, autoSkip: true, restoreAudio: true,
    showDebugLogs: false, notifications: "none"
  };

  function validateSettings(value) {
    const source = value && typeof value === "object" ? value : {};
    return {
      enabled: typeof source.enabled === "boolean" ? source.enabled : DEFAULT_SETTINGS.enabled,
      autoMute: typeof source.autoMute === "boolean" ? source.autoMute : DEFAULT_SETTINGS.autoMute,
      autoSkip: typeof source.autoSkip === "boolean" ? source.autoSkip : DEFAULT_SETTINGS.autoSkip,
      restoreAudio: typeof source.restoreAudio === "boolean" ? source.restoreAudio : DEFAULT_SETTINGS.restoreAudio,
      showDebugLogs: typeof source.showDebugLogs === "boolean" ? source.showDebugLogs : DEFAULT_SETTINGS.showDebugLogs,
      notifications: ["none", "ad-muted"].includes(source.notifications) ? source.notifications : DEFAULT_SETTINGS.notifications
    };
  }

  async function getSettings(storageArea = root.chrome?.storage?.local) {
    if (!storageArea) return validateSettings();
    try {
      const result = await storageArea.get(STORAGE_KEY);
      return validateSettings(result && result[STORAGE_KEY]);
    } catch (error) {
      if (root.QuietTubeLogger) {
        root.QuietTubeLogger.error("Could not read settings; using defaults", error);
      } else {
        console.error("[QuietTube] Could not read settings; using defaults", error);
      }
      return validateSettings();
    }
  }

  async function saveSettings(settings, storageArea = root.chrome?.storage?.local) {
    const validated = validateSettings(settings);
    if (!storageArea) return validated;
    await storageArea.set({ [STORAGE_KEY]: validated });
    return validated;
  }

  const QuietTubeStorage = { validateSettings, getSettings, saveSettings, DEFAULT_SETTINGS };
  root.QuietTubeStorage = QuietTubeStorage;
  if (typeof module !== "undefined" && module.exports) module.exports = QuietTubeStorage;
})(typeof globalThis !== "undefined" ? globalThis : this);
