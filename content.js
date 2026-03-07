// content.js — injected into every page

(function () {
  "use strict";

  // ── State ──────────────────────────────────────────────────────────────────

  let floatBtn = null;
  let panel = null;
  let lastSelection = "";
  let selectionRect = null;

  // ── Floating button ────────────────────────────────────────────────────────

  function createFloatBtn() {
    const btn = document.createElement("button");
    btn.id = "__hp_float_btn__";
    btn.textContent = "Paraphrase";
    btn.setAttribute("aria-label", "Paraphrase selected text");
    document.body.appendChild(btn);

    btn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      removeFloatBtn();
      requestParaphrase(lastSelection, selectionRect);
    });

    return btn;
  }

  function showFloatBtn(rect, text) {
    removeFloatBtn();
    lastSelection = text;
    selectionRect = rect;

    floatBtn = createFloatBtn();

    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const btnWidth = 100;
    let left = rect.left + scrollX + rect.width / 2 - btnWidth / 2;
    let top = rect.top + scrollY - 42;

    // Keep inside viewport horizontally
    left = Math.max(scrollX + 8, Math.min(left, scrollX + window.innerWidth - btnWidth - 8));
    if (top < scrollY + 8) {
      top = rect.bottom + scrollY + 8;
    }

    floatBtn.style.left = left + "px";
    floatBtn.style.top = top + "px";
  }

  function removeFloatBtn() {
    if (floatBtn) {
      floatBtn.remove();
      floatBtn = null;
    }
  }

  // ── Panel ──────────────────────────────────────────────────────────────────

  function showPanel(anchorRect, resultText, isError) {
    removePanel();

    panel = document.createElement("div");
    panel.id = "__hp_panel__";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Paraphrase result");

    const header = document.createElement("div");
    header.className = "__hp_panel_header__";

    const title = document.createElement("span");
    title.className = "__hp_panel_title__";
    title.textContent = isError ? "Error" : "Paraphrased";

    const closeBtn = document.createElement("button");
    closeBtn.className = "__hp_close_btn__";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.innerHTML = "&#10005;";
    closeBtn.addEventListener("click", removePanel);

    header.appendChild(title);
    header.appendChild(closeBtn);

    const body = document.createElement("div");
    body.className = "__hp_panel_body__";
    body.textContent = resultText;
    if (isError) body.classList.add("__hp_error__");

    panel.appendChild(header);
    panel.appendChild(body);

    if (!isError) {
      const footer = document.createElement("div");
      footer.className = "__hp_panel_footer__";

      const copyBtn = document.createElement("button");
      copyBtn.className = "__hp_copy_btn__";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(resultText).then(() => {
          copyBtn.textContent = "Copied!";
          setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
        });
      });

      footer.appendChild(copyBtn);
      panel.appendChild(footer);
    }

    document.body.appendChild(panel);
    positionPanel(anchorRect);
  }

  function showLoadingPanel(anchorRect) {
    removePanel();

    panel = document.createElement("div");
    panel.id = "__hp_panel__";

    const spinner = document.createElement("div");
    spinner.className = "__hp_spinner__";

    const msg = document.createElement("span");
    msg.className = "__hp_loading_text__";
    msg.textContent = "Paraphrasing…";

    panel.appendChild(spinner);
    panel.appendChild(msg);
    document.body.appendChild(panel);
    positionPanel(anchorRect);
  }

  function positionPanel(anchorRect) {
    if (!panel) return;

    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    const panelW = 320;

    let left = anchorRect.left + scrollX + anchorRect.width / 2 - panelW / 2;
    let top = anchorRect.bottom + scrollY + 10;

    left = Math.max(scrollX + 8, Math.min(left, scrollX + window.innerWidth - panelW - 8));

    panel.style.left = left + "px";
    panel.style.top = top + "px";
  }

  function removePanel() {
    if (panel) {
      panel.remove();
      panel = null;
    }
  }

  // ── Paraphrase request ─────────────────────────────────────────────────────

  function requestParaphrase(text, rect) {
    showLoadingPanel(rect);

    chrome.runtime.sendMessage({ type: "PARAPHRASE_REQUEST", text }, (response) => {
      if (chrome.runtime.lastError) {
        showPanel(rect, "Extension error: " + chrome.runtime.lastError.message, true);
        return;
      }

      if (!response.ok) {
        if (response.error === "NO_API_KEY") {
          showPanel(
            rect,
            "No API key set. Click the extension icon in the toolbar to add your Anthropic API key.",
            true
          );
        } else {
          showPanel(rect, "API error: " + response.error, true);
        }
        return;
      }

      showPanel(rect, response.result, false);
    });
  }

  // ── Selection listener ─────────────────────────────────────────────────────

  document.addEventListener("mouseup", (e) => {
    // Don't trigger if click is inside our own UI
    if (
      (floatBtn && floatBtn.contains(e.target)) ||
      (panel && panel.contains(e.target))
    ) {
      return;
    }

    setTimeout(() => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : "";

      if (!text || text.length < 3) {
        removeFloatBtn();
        return;
      }

      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      showFloatBtn(rect, text);
    }, 10);
  });

  // Hide button/panel when clicking elsewhere
  document.addEventListener("mousedown", (e) => {
    if (floatBtn && !floatBtn.contains(e.target)) {
      removeFloatBtn();
    }
    if (panel && !panel.contains(e.target)) {
      removePanel();
    }
  });

  // Hide on selection collapse (e.g., pressing Escape or clicking away)
  document.addEventListener("selectionchange", () => {
    const sel = window.getSelection();
    if (!sel || sel.toString().trim().length < 3) {
      removeFloatBtn();
    }
  });

  // ── Context menu trigger (from background.js) ──────────────────────────────

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "CONTEXT_MENU_PARAPHRASE") {
      const sel = window.getSelection();
      let rect = { left: 100, top: 100, bottom: 130, width: 0 };
      if (sel && sel.rangeCount > 0) {
        rect = sel.getRangeAt(0).getBoundingClientRect();
      }
      removeFloatBtn();
      requestParaphrase(message.text, rect);
    }
  });
})();
