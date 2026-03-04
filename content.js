const QUALITY_LABELS = {
  "1080p": ["1080p60", "1080p"],
  "480p": ["480p"],
  "720p": ["720p60", "720p"],
  "360p": ["360p"],
};

let pendingQuality = null;
let isApplying = false;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Click an element and wait a bit
async function click(el) {
  el.click();
  await sleep(400);
}

// Find a visible element matching a selector
function find(selector) {
  return document.querySelector(selector);
}

// Find all visible elements matching a selector
function findAll(selector) {
  return Array.from(document.querySelectorAll(selector));
}

async function setQualityViaUI(targetQuality) {
  if (isApplying) return;
  isApplying = true;

  try {
    const labels = QUALITY_LABELS[targetQuality] || QUALITY_LABELS["480p"];

    // 1. Find and click the settings gear icon on the player
    const settingsBtn = find(".ytp-settings-button");
    if (!settingsBtn) {
      isApplying = false;
      return;
    }
    await click(settingsBtn);

    // 2. Wait for settings menu, then find "Quality" menu item
    await sleep(300);
    const menuItems = findAll(".ytp-menuitem");
    const qualityItem = menuItems.find((el) =>
      el.textContent.includes("Quality"),
    );
    if (!qualityItem) {
      // Close menu and bail
      await click(settingsBtn);
      isApplying = false;
      return;
    }
    await click(qualityItem);

    // 3. Wait for quality submenu
    await sleep(300);

    // 4. Find the quality options and pick the best match
    const qualityOptions = findAll(".ytp-menuitem");

    let chosen = null;
    for (const label of labels) {
      chosen = qualityOptions.find((el) => {
        const text = el.textContent.trim();
        return text.startsWith(label) || text.includes(label);
      });
      if (chosen) break;
    }

    // Fallback: try partial match (e.g. "1080" in "1080p60 HD")
    if (!chosen) {
      const num = targetQuality.replace("p", "");
      chosen = qualityOptions.find((el) => el.textContent.includes(num));
    }

    if (chosen) {
      await click(chosen);
      console.log(
        `[YT WiFi Quality] Set to: ${chosen.textContent.trim()} (target: ${targetQuality})`,
      );
    } else {
      // Dismiss menu if nothing matched
      await click(settingsBtn);
    }
  } catch (e) {
    console.warn("[YT WiFi Quality] Error setting quality:", e);
  }

  isApplying = false;
}

function retrySetQuality(quality, attempts = 8, interval = 1500) {
  if (attempts <= 0) return;
  // Only try if there's a video player present
  if (find(".ytp-settings-button")) {
    setQualityViaUI(quality);
  } else {
    setTimeout(
      () => retrySetQuality(quality, attempts - 1, interval),
      interval,
    );
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "APPLY_QUALITY") {
    pendingQuality = msg.quality;
    retrySetQuality(msg.quality);
    sendResponse({ ok: true });
  }
});

// Auto-apply on page load using saved quality
function autoApply() {
  chrome.storage.local.get(["currentQuality"], (data) => {
    if (data.currentQuality) {
      pendingQuality = data.currentQuality;
      retrySetQuality(data.currentQuality);
    }
  });
}

// Handle YouTube SPA navigation
let lastPath = location.pathname + location.search;
new MutationObserver(() => {
  const current = location.pathname + location.search;
  if (current !== lastPath) {
    lastPath = current;
    if (location.pathname.startsWith("/watch")) {
      setTimeout(autoApply, 2500); // wait for player to load
    }
  }
}).observe(document.documentElement, { subtree: true, childList: true });

// Initial run
if (location.pathname.startsWith("/watch")) {
  setTimeout(autoApply, 3000);
}
