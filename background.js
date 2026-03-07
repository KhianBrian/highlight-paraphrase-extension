// background.js — service worker

const STORAGE_KEY_API = "groq_api_key";

// ── Context menu ──────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "paraphrase",
    title: "Paraphrase Text",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "paraphrase" && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      type: "CONTEXT_MENU_PARAPHRASE",
      text: info.selectionText,
    });
  }
});

// ── Message handler ───────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "PARAPHRASE_REQUEST") {
    handleParaphrase(message.text)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // keep channel open for async response
  }

  if (message.type === "SAVE_API_KEY") {
    chrome.storage.local.set({ [STORAGE_KEY_API]: message.key }, () =>
      sendResponse({ ok: true })
    );
    return true;
  }

  if (message.type === "GET_API_KEY") {
    chrome.storage.local.get(STORAGE_KEY_API, (data) =>
      sendResponse({ key: data[STORAGE_KEY_API] || "" })
    );
    return true;
  }
});

// ── Paraphrase via Groq API (free tier) ──────────────────────────────────────

async function handleParaphrase(text) {
  const data = await new Promise((resolve) =>
    chrome.storage.local.get(STORAGE_KEY_API, resolve)
  );

  const apiKey = data[STORAGE_KEY_API];
  if (!apiKey) {
    throw new Error("NO_API_KEY");
  }

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `Paraphrase the following text. Return only the paraphrased version with no preamble, explanation, or quotation marks:\n\n${text}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const msg = body?.error?.message || `API error ${response.status}`;
    throw new Error(msg);
  }

  const json = await response.json();
  return json.choices?.[0]?.message?.content ?? "";
}
