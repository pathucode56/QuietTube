"use strict";

const STORAGE_KEY = "quiettube_settings";
const DEFAULT_SETTINGS = {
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
    notifications: ["none", "ad-muted"].includes(source.notifications) ? source.notifications : "none"
  };
}

async function getSettings() {
  try {
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    return validateSettings(stored[STORAGE_KEY]);
  } catch (_) {
    return validateSettings();
  }
}

async function saveSettings(settings) {
  await chrome.storage.local.set({ [STORAGE_KEY]: validateSettings(settings) });
}

function setFeatureState(id, enabled) {
  const element = document.getElementById(id);
  element.textContent = enabled ? "Enabled" : "Disabled";
  element.style.color = enabled ? "#27d3a2" : "#8d96a8";
}

async function getActiveTabStatus(settings) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !/^https?:\/\/(www\.|m\.|music\.)?youtube\.com\//.test(tab.url || "")) {
      return { enabled: settings.enabled, youTubeTab: false, playerState: "unavailable" };
    }
    return await chrome.tabs.sendMessage(tab.id, { type: "quiettube:get-status" });
  } catch (_) {
    return { enabled: settings.enabled, youTubeTab: false, playerState: "unavailable" };
  }
}

function render(settings, status) {
  const enabled = Boolean(settings.enabled);
  const toggle = document.getElementById("masterToggle");
  toggle.classList.toggle("off", !enabled);
  toggle.setAttribute("aria-checked", String(enabled));
  document.getElementById("toggleLabel").textContent = enabled ? "Enabled" : "Disabled";
  document.getElementById("statusDot").classList.toggle("off", !enabled);
  document.getElementById("extensionStatus").textContent = enabled ? "Enabled" : "Disabled";
  document.getElementById("tabStatus").textContent = status.youTubeTab ? "Detected" : "Not detected";
  document.getElementById("playerStatus").textContent = status.playerState || "Unavailable";
  setFeatureState("muteStatus", enabled && settings.autoMute);
  setFeatureState("skipStatus", enabled && settings.autoSkip);
  setFeatureState("restoreStatus", enabled && settings.restoreAudio);
}

async function refresh() {
  const settings = await getSettings();
  const status = await getActiveTabStatus(settings);
  render(settings, status);
}

document.getElementById("masterToggle").addEventListener("click", async () => {
  const settings = await getSettings();
  settings.enabled = !settings.enabled;
  await saveSettings(settings);
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.tabs.sendMessage(tab.id, {
        type: "quiettube:set-enabled",
        enabled: settings.enabled
      });
    }
  } catch (_) {}
  await refresh();
});

document.getElementById("settingsButton").addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

document.getElementById("privacyButton").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("PRIVACY.md") });
});

chrome.storage.onChanged.addListener(refresh);
refresh();
