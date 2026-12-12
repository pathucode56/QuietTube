(function (root) {
  "use strict";

  const constants = root.QuietTubeConstants;
  const storage = root.QuietTubeStorage;
  const logger = root.QuietTubeLogger;

  if (root.QuietTubeContentInitialized) return;
  root.QuietTubeContentInitialized = true;

  const controller = new root.QuietTubeAdController();
  const detector = new root.QuietTubeAdDetector((adDetected) => controller.onAdState(adDetected));
  const audio = new root.QuietTubeAudioManager();
  const skip = new root.QuietTubeSkipHandler();
  const navigation = new root.QuietTubeNavigationHandler(() => controller.resetForNavigation());

  controller.setComponents(detector, audio, skip, navigation);

  async function initialize() {
    try {
      const settings = await storage.getSettings();
      await controller.start(settings);
    } catch (error) {
      logger.error("Content script initialization failed", error);
    }
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== "string") return false;

    if (message.type === constants.MESSAGES.GET_STATUS) {
      sendResponse(controller.getStatus());
      return true;
    }

    if (message.type === constants.MESSAGES.SET_ENABLED) {
      storage.getSettings().then((settings) => {
        const next = { ...settings, enabled: Boolean(message.enabled) };
        storage.saveSettings(next).then(() => {
          controller.updateSettings(next);
          sendResponse(controller.getStatus());
        }).catch((error) => {
          logger.error("Failed to persist enable setting", error);
          sendResponse(controller.getStatus());
        });
      });
      return true;
    }

    if (message.type === constants.MESSAGES.SETTINGS_CHANGED) {
      storage.getSettings().then((settings) => {
        controller.updateSettings(settings);
        sendResponse(controller.getStatus());
      });
      return true;
    }

    return false;
  });

  initialize();
  root.QuietTubeController = controller;
})(typeof globalThis !== "undefined" ? globalThis : this);
