# YouTube WiFi Quality — Chrome Extension

Automatically sets YouTube video quality based on your WiFi network name.

## How It Works
- You define rules: WiFi name → quality (1080p or 480p)
- Unknown networks default to **480p**
- Click "Apply to Current YouTube Tab" to enforce quality on the current video

## Installation

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer Mode** (top right toggle)
3. Click **"Load unpacked"**
4. Select this folder (`youtube-wifi-extension`)

## Usage

1. Click the extension icon in your toolbar
2. Enter your WiFi name (SSID) and desired quality, then click **+ Add Rule**
3. Type your current WiFi name in the status bar field (Chrome doesn't expose WiFi names directly — you enter it manually or it persists from last session)
4. Open a YouTube video and click **▶ Apply to Current YouTube Tab**

## Notes

- Chrome extensions cannot automatically read your WiFi SSID (OS security restriction). You set your current network name manually once; the extension remembers it.
- Quality is applied when you click "Apply" or when a new YouTube video loads (using the last known quality setting).
- Rules are synced across Chrome instances via your Google account.

## File Structure

```
youtube-wifi-extension/
├── manifest.json      — Extension config
├── background.js      — Service worker / message router
├── content.js         — Injected into YouTube to set quality
├── popup.html         — Extension popup UI
└── icons/             — Extension icons (add your own PNGs)
```
