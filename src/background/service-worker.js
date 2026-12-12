"use strict";

const STORAGE_KEY = "quiettube_settings";
const DEFAULT_SETTINGS = {
  enabled: true,
  autoMute: true,
  autoSkip: true,
  restoreAudio: true,
  showDebugLogs: false,
  notifications: "none"
};

function validate(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    enabled: typeof source.enabled === "boolean" ? source.enabled : DEFAULT_SETTINGS.enabled,
    autoMute: typeof source.autoMute === "boolean" ? source.autoMute : DEFAULT_SETTINGS.autoMute,
    autoSkip: typeof source.autoSkip === "boolean" ? source.autoSkip : DEFAULT_SETTINGS.autoSkip,
    restoreAudio: typeof source.restoreAudio === "boolean" ? source.restoreAudio : DEFAULT_SETTINGS.restoreAudio,
    showDebugLogs: typeof source.showDebugLogs === "boolean" ? source.showDebugLogs : DEFAULT_SETTINGS.showDebugLogs,
    notifications: ["none", "ad-muted"].includes(source.notifications) ? source.notifications : "none"
  };
}

async function updateBadge() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  const settings = validate(stored[STORAGE_KEY]);
  await chrome.action.setBadgeText({ text: settings.enabled ? "" : "OFF" });
  await chrome.action.setBadgeBackgroundColor({ color: settings.enabled ? "#27d3a2" : "#6b7280" });
}

chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  if (!stored[STORAGE_KEY]) {
    await chrome.storage.local.set({ [STORAGE_KEY]: DEFAULT_SETTINGS });
  }
  await updateBadge();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes[STORAGE_KEY]) updateBadge().catch(() => {});
});

updateBadge().catch(() => {});
