// popup.js

const apiKeyInput = document.getElementById("apiKeyInput");
const saveBtn = document.getElementById("saveBtn");
const statusMsg = document.getElementById("statusMsg");
const keyDot = document.getElementById("keyDot");
const keyStatusText = document.getElementById("keyStatusText");

// Load existing key on open
chrome.runtime.sendMessage({ type: "GET_API_KEY" }, (response) => {
  if (response && response.key) {
    apiKeyInput.value = response.key;
    setKeyStatus(true);
  }
});

saveBtn.addEventListener("click", () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    showStatus("Please enter an API key.", true);
    return;
  }
  if (!key.startsWith("gsk_")) {
    showStatus("Key should start with gsk_", true);
    return;
  }

  chrome.runtime.sendMessage({ type: "SAVE_API_KEY", key }, (response) => {
    if (response && response.ok) {
      showStatus("API key saved!", false);
      setKeyStatus(true);
    } else {
      showStatus("Failed to save key.", true);
    }
  });
});

// Allow saving with Enter key
apiKeyInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") saveBtn.click();
});

function showStatus(msg, isError) {
  statusMsg.textContent = msg;
  statusMsg.className = "status-msg" + (isError ? " error" : "");
  setTimeout(() => (statusMsg.textContent = ""), 3000);
}

function setKeyStatus(active) {
  keyDot.className = "key-status-dot" + (active ? " active" : "");
  keyStatusText.textContent = active ? "API key saved" : "No API key saved";
}
