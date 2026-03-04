let selectedQuality = "1080p";
let rules = [];
let currentSSID = "";

function selectQuality(q) {
  selectedQuality = q;
  document.getElementById("btn1080").className =
    q === "1080p" ? "active-1080" : "";
  document.getElementById("btn480").className =
    q === "480p" ? "active-480" : "";
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

function saveRules(callback) {
  chrome.storage.sync.set({ networkRules: rules }, () => {
    updateStatus();
    if (callback) callback();
  });
}

function renderRules() {
  const list = document.getElementById("rulesList");
  if (rules.length === 0) {
    list.innerHTML = `<div class="no-rules">No rules yet — add your first network above</div>`;
    return;
  }
  list.innerHTML = rules
    .map((r, i) => {
      const isActive =
        currentSSID && currentSSID.toLowerCase() === r.ssid.toLowerCase();
      const qClass = r.quality === "1080p" ? "hd" : "sd";
      return `
      <div class="rule-item ${isActive ? "active-rule" : ""}">
        <span class="rule-ssid" title="${r.ssid}">${isActive ? "▸ " : ""}${r.ssid}</span>
        <span class="rule-quality ${qClass}">${r.quality}</span>
        <button class="rule-delete" data-index="${i}" title="Remove">✕</button>
      </div>`;
    })
    .join("");

  // Attach delete handlers (no inline onclick)
  list.querySelectorAll(".rule-delete").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.index, 10);
      rules.splice(idx, 1);
      saveRules();
      renderRules();
      showToast("Rule removed");
    });
  });
}

// ── Add rule ────────────────────────────────────────────────────
function addRule() {
  const ssid = document.getElementById("ssidInput").value.trim();
  if (!ssid) {
    showToast("Enter a WiFi name first");
    return;
  }
  if (rules.find((r) => r.ssid.toLowerCase() === ssid.toLowerCase())) {
    showToast("Rule for this network already exists");
    return;
  }
  rules.push({ ssid, quality: selectedQuality });
  document.getElementById("ssidInput").value = "";
  saveRules();
  renderRules();
  showToast(`✓ ${ssid} → ${selectedQuality}`);
}

// ── Status bar ──────────────────────────────────────────────────
function updateStatus() {
  const dot = document.getElementById("wifiDot");
  const badge = document.getElementById("qualityBadge");

  if (!currentSSID) {
    dot.className = "wifi-dot";
    badge.className = "quality-badge";
    badge.textContent = "—";
    return;
  }

  const match = rules.find(
    (r) => r.ssid.toLowerCase() === currentSSID.toLowerCase(),
  );
  const quality = match ? match.quality : "480p";

  dot.className = "wifi-dot " + (match ? "active" : "unknown");
  badge.className = "quality-badge " + (quality === "1080p" ? "hd" : "sd");
  badge.textContent = quality;

  chrome.storage.local.set({ currentQuality: quality, currentSSID });
}

// ── Apply to YouTube tab ────────────────────────────────────────
function applyNow() {
  const match = rules.find(
    (r) => r.ssid.toLowerCase() === (currentSSID || "").toLowerCase(),
  );
  const quality = match ? match.quality : "480p";

  chrome.storage.local.set({ currentQuality: quality, currentSSID }, () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (tab && tab.url && tab.url.includes("youtube.com/watch")) {
        chrome.tabs.sendMessage(
          tab.id,
          { type: "APPLY_QUALITY", quality },
          (resp) => {
            if (chrome.runtime.lastError) {
              // Content script may not be ready — inject it first
              chrome.scripting.executeScript(
                { target: { tabId: tab.id }, files: ["content.js"] },
                () => {
                  setTimeout(() => {
                    chrome.tabs.sendMessage(tab.id, {
                      type: "APPLY_QUALITY",
                      quality,
                    });
                    showToast(`✓ Applied ${quality} to YouTube`);
                  }, 800);
                },
              );
            } else {
              showToast(`✓ Applied ${quality} to YouTube`);
            }
          },
        );
      } else if (tab && tab.url && tab.url.includes("youtube.com")) {
        showToast("Navigate to a video first");
      } else {
        showToast("Open a YouTube video tab first");
      }
    });
  });
}

// ── SSID input ──────────────────────────────────────────────────
function handleSSIDInput(e) {
  currentSSID = e.target.value.trim();
  updateStatus();
}

// ── Wire up everything on DOM ready ────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Buttons
  document
    .getElementById("btn1080")
    .addEventListener("click", () => selectQuality("1080p"));
  document
    .getElementById("btn480")
    .addEventListener("click", () => selectQuality("480p"));
  document.getElementById("btnAdd").addEventListener("click", addRule);
  document.getElementById("applyBtn").addEventListener("click", applyNow);

  // SSID live input in status bar
  document
    .getElementById("ssidLive")
    .addEventListener("input", handleSSIDInput);
  document.getElementById("ssidLive").addEventListener("keydown", (e) => {
    if (e.key === "Enter") applyNow();
  });

  // Enter in rule input
  document.getElementById("ssidInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") addRule();
  });

  // Load persisted data
  chrome.storage.sync.get(["networkRules"], (data) => {
    rules = data.networkRules || [];
    chrome.storage.local.get(["currentSSID"], (local) => {
      currentSSID = local.currentSSID || "";
      if (currentSSID) {
        document.getElementById("ssidLive").value = currentSSID;
      }
      renderRules();
      updateStatus();
    });
  });
});
