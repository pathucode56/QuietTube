"use strict";

const STORAGE_KEY = "quiettube_settings";
const DEFAULT_SETTINGS = {
  enabled: true, autoMute: true, autoSkip: true, restoreAudio: true,
  showDebugLogs: false, notifications: "none"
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

async function load() {
  let settings = DEFAULT_SETTINGS;
  try {
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    settings = validate(stored[STORAGE_KEY]);
  } catch (error) {
    document.getElementById("saveStatus").textContent = "Could not load settings; defaults are shown.";
    console.error("[QuietTube] Could not load options", error);
  }
  document.getElementById("enabled").checked = settings.enabled;
  document.getElementById("autoMute").checked = settings.autoMute;
  document.getElementById("autoSkip").checked = settings.autoSkip;
  document.getElementById("restoreAudio").checked = settings.restoreAudio;
  document.getElementById("showDebugLogs").checked = settings.showDebugLogs;
  document.getElementById("notifications").value = settings.notifications;
}

async function save() {
  const settings = validate({
    enabled: document.getElementById("enabled").checked,
    autoMute: document.getElementById("autoMute").checked,
    autoSkip: document.getElementById("autoSkip").checked,
    restoreAudio: document.getElementById("restoreAudio").checked,
    showDebugLogs: document.getElementById("showDebugLogs").checked,
    notifications: document.getElementById("notifications").value
  });
  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: settings });
    document.getElementById("saveStatus").textContent = "Saved";
  } catch (error) {
    document.getElementById("saveStatus").textContent = "Could not save settings. Check extension storage.";
    console.error("[QuietTube] Failed to save options", error);
    return;
  }
  setTimeout(() => { document.getElementById("saveStatus").textContent = ""; }, 1500);
}

document.querySelectorAll("input, select").forEach((control) => {
  control.addEventListener("change", save);
});
load();
