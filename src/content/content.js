(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants;
  const storage = root.QuietTubeStorage;
  const logger = root.QuietTubeLogger;

  if (root.QuietTubeContentInitialized) return;
  root.QuietTubeContentInitialized = true;

  const controller = new root.QuietTubeAdController();
  const detector = new root.QuietTubeAdDetector((adDetected) => controller.onAdState(adDetected));
  detector.onPlayerChange = () => controller.onPlayerChange();
  detector.onAdSegmentChange = () => controller.onAdSegmentChange();
  const audio = new root.QuietTubeAudioManager();
  const skip = new root.QuietTubeSkipHandler(() => detector.adActive, () => controller.onSkipClicked());
  const navigation = new root.QuietTubeNavigationHandler((phase) => controller.onNavigation(phase));

  controller.setComponents(detector, audio, skip, navigation);

  async function initialize() {
    try {
      const settingsRevision = controller.settingsRevision;
      const settings = await storage.getSettings();
      if (controller.settingsRevision !== settingsRevision) return;
      await controller.start(settings);
    } catch (error) {
      logger.error("Content script initialization failed", error);
    }
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message !== "object" || Array.isArray(message)
      || typeof message.type !== "string") return false;

    if (message.type === constants.MESSAGES.GET_STATUS) {
      sendResponse(controller.getStatus());
      return true;
    }

    if (message.type === constants.MESSAGES.SET_ENABLED) {
      if (typeof message.enabled !== "boolean") {
        sendResponse({
          ...controller.getStatus(),
          error: "Invalid enabled setting. Expected a boolean."
        });
        return true;
      }
      storage.getSettings().then((settings) => {
        const next = { ...settings, enabled: message.enabled };
        storage.saveSettings(next).then(() => {
          controller.updateSettings(next);
          sendResponse(controller.getStatus());
        }).catch((error) => {
          logger.error("Failed to persist enable setting", error);
          sendResponse(controller.getStatus());
        });
      }).catch((error) => {
        logger.error("Failed to update enable setting", error);
        sendResponse({ ...controller.getStatus(), error: "Could not update QuietTube settings." });
      });
      return true;
    }

    if (message.type === constants.MESSAGES.SETTINGS_CHANGED) {
      storage.getSettings().then((settings) => {
        controller.updateSettings(settings);
        sendResponse(controller.getStatus());
      }).catch((error) => {
        logger.error("Failed to refresh settings", error);
        sendResponse(controller.getStatus());
      });
      return true;
    }

    return false;
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local" || !changes[constants.STORAGE_KEY]) return;
    const settings = storage.validateSettings(changes[constants.STORAGE_KEY].newValue);
    controller.updateSettings(settings);
  });

  initialize();
  root.QuietTubeController = controller;
})(typeof globalThis !== "undefined" ? globalThis : this);
