# Highlight-to-Paraphrase Assistant

A Chrome extension that lets you paraphrase selected text directly on any webpage — no tab switching, no copy-pasting into external tools.

## Demo

1. Highlight any text on a webpage
2. Click the **Paraphrase** button that appears above the selection
3. Read the result in the floating panel and click **Copy**

## Features

- Floating **Paraphrase** button appears automatically on text selection
- Right-click context menu option as a fallback
- Instant paraphrasing powered by **Groq** (Llama 3.3 70B)
- One-click copy to clipboard
- Minimal, non-intrusive UI that works on any website
- API key stored locally in Chrome — never sent anywhere except Groq

## Setup

### 1. Get a free Groq API key

1. Go to [console.groq.com](https://console.groq.com)
2. Sign up for free (no credit card required)
3. Navigate to **API Keys** → **Create API Key**
4. Copy the key (starts with `gsk_...`)

### 2. Load the extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top-right)
3. Click **Load unpacked**
4. Select the `HighlightParaphraser/` folder

### 3. Add your API key

1. Click the extension icon in the Chrome toolbar
2. Paste your Groq API key into the input field
3. Click **Save**

You're ready to go.

## File Structure

```
HighlightParaphraser/
├── manifest.json     # Extension config (Manifest V3)
├── background.js     # Service worker: context menu + Groq API calls
├── content.js        # Injected into pages: floating button + result panel
├── popup.html        # Extension popup (API key management)
├── popup.js          # Popup logic
├── popup.css         # Styles for popup and injected UI
└── icons/            # Extension icons (16px, 48px, 128px)
```

## Usage Notes

- The extension works on most websites. Some sites with strict Content Security Policies may block the floating panel.
- The Groq free tier allows 14,400 requests/day — more than enough for everyday use.
- Your API key is stored in Chrome's local storage and is never logged or transmitted anywhere other than the Groq API.

## Tech Stack

- Vanilla JavaScript (no build step required)
- Chrome Extensions Manifest V3
- [Groq API](https://console.groq.com) — `llama-3.3-70b-versatile` model
