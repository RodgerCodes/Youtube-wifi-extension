// Default network rules
const DEFAULT_RULES = [];
const DEFAULT_FALLBACK = "480p";

// Initialize storage with defaults if empty
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(["networkRules", "fallbackQuality"], (data) => {
    if (!data.networkRules) {
      chrome.storage.sync.set({ networkRules: DEFAULT_RULES });
    }
    if (!data.fallbackQuality) {
      chrome.storage.sync.set({ fallbackQuality: DEFAULT_FALLBACK });
    }
  });
});

// Listen for messages from popup or content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_QUALITY_FOR_NETWORK") {
    const ssid = message.ssid;
    chrome.storage.sync.get(["networkRules", "fallbackQuality"], (data) => {
      const rules = data.networkRules || [];
      const fallback = data.fallbackQuality || "480p";
      const match = rules.find(
        (rule) => rule.ssid.trim().toLowerCase() === ssid.trim().toLowerCase(),
      );
      sendResponse({
        quality: match ? match.quality : fallback,
        matched: !!match,
      });
    });
    return true; // async response
  }

  if (message.type === "INJECT_QUALITY") {
    // Re-run content script on active YouTube tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].url && tabs[0].url.includes("youtube.com")) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: "APPLY_QUALITY",
          quality: message.quality,
        });
      }
    });
  }
});
