const compassHost = document.createElement("div");
compassKeyboardHosts.add(compassHost);
const compassOnChat = location.origin === "https://chatgpt.com";
if (compassOnChat) {
  function reportConversationLocation() {
    if (!/\/c\/[a-zA-Z0-9-]+\/?$/.test(location.pathname)) return;
    chrome.runtime.sendMessage({ type: "chat-location-changed", url: location.href }).catch(() => {});
  }
  window.navigation?.addEventListener("currententrychange", reportConversationLocation);
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message.type === "chat-location") reply(location.href);
  });
  reportConversationLocation();
}
const compassRoot = compassHost.attachShadow({ mode: "closed" });
const compassStyle = document.createElement("style");
compassStyle.textContent = `
  :host {
    all: initial;
    position: fixed;
    right: 16px;
    bottom: ${compassOnChat ? "20px" : "86px"};
    z-index: 2147483647;
    display: grid;
    justify-items: end;
    gap: 8px;
  }
  .compass-toggle {
    font: 600 14px system-ui, sans-serif;
    color: #172017;
    background: #c6ea98;
    border: 1px solid #172017;
    border-radius: 24px;
    padding: 10px 16px;
    cursor: pointer;
    box-shadow: 0 4px 18px #0007;
  }
  .compass-toggle:hover { background: #d9f6b7; }
  .compass-toggle:focus-visible { outline: 2px solid white; outline-offset: 2px; }
  .compass-panel {
    box-sizing: border-box;
    width: min(385px, calc(100vw - 32px));
    max-height: min(620px, calc(100vh - 148px));
    overflow: auto;
    padding: 0;
    border: 1px solid #606b5e;
    border-radius: 12px;
    color-scheme: dark;
    color: #f5f1e8;
    font: 14px system-ui, sans-serif;
    background: #171a18;
    box-shadow: 0 8px 28px #0009;
  }
  .compass-panel[hidden] { display: none; }
  @media (prefers-reduced-motion: no-preference) {
    .compass-toggle { transition: background-color 150ms ease, box-shadow 150ms ease; }
    .compass-toggle:hover { box-shadow: 0 6px 20px #0009; }
    .compass-panel {
      transform-origin: bottom right;
      transition: opacity 180ms ease, transform 180ms ease, display 180ms allow-discrete;
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    .compass-panel[hidden] {
      opacity: 0;
      transform: translateY(8px) scale(.985);
      pointer-events: none;
    }
    @starting-style {
      .compass-panel:not([hidden]) { opacity: 0; transform: translateY(8px) scale(.985); }
    }
  }
`;

const compassPanel = document.createElement("section");
compassPanel.id = "music-compass-panel";
compassPanel.className = "compass-panel";
compassPanel.setAttribute("aria-label", "Panel de Music Compass");
compassPanel.hidden = true;

let refreshCompass;
let compassTimer;

function pastePromptIntoChat(text) {
  const selectors = "#prompt-textarea[contenteditable='true'], textarea#prompt-textarea, "
    + "main [data-composer-markdown][contenteditable='true'][role='textbox']";
  const composers = [...document.querySelectorAll(selectors)].filter((field) =>
    field.getClientRects().length && !field.disabled && !field.readOnly
  );
  if (composers.length !== 1) {
    throw new Error("No encontré el cuadro del chat. Podés usar Copiar último prompt.");
  }
  const [composer] = composers;
  const textarea = composer instanceof HTMLTextAreaElement;
  const draft = textarea ? composer.value : composer.innerText;
  composer.focus();
  const normalizedDraft = draft.trim().replace(/\s+/g, " ");
  const normalizedPrompt = text.trim().replace(/\s+/g, " ");
  if (normalizedDraft === normalizedPrompt || normalizedDraft.endsWith(" " + normalizedPrompt)) return false;

  if (textarea) {
    composer.setSelectionRange(draft.length, draft.length);
  } else {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(composer);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  const insertion = draft.trim() ? "\n\n" + text : text;
  if (!document.execCommand("insertText", false, insertion)) {
    throw new Error("No se pudo pegar en el chat. Podés usar Copiar último prompt.");
  }
  return true;
}

async function loadCompassPanel() {
  const extensionUrl = (path) => chrome.runtime.getURL(path);
  const [{ mountPanel }, markup, styles] = await Promise.all([
    import(extensionUrl("panel.mjs")),
    fetch(extensionUrl("popup.html")).then((response) => response.text()),
    fetch(extensionUrl("popup.css")).then((response) => response.text())
  ]);
  const template = new DOMParser().parseFromString(markup, "text/html");
  const sharedStyle = document.createElement("style");
  sharedStyle.textContent = styles;
  compassRoot.prepend(sharedStyle);
  compassPanel.replaceChildren(...template.body.children);
  return mountPanel(compassPanel, {
    searchOnly: compassOnChat,
    pastePrompt: compassOnChat ? pastePromptIntoChat : undefined,
    readCurrent: compassOnChat ? undefined : readTrack,
    readCover: () => document.querySelector("ytmusic-miniplayer ytmusic-track-info img, ytmusic-player-bar .thumbnail img")?.currentSrc,
    closePanel: () => {
      compassToggle.click();
      compassToggle.focus();
    },
    openTab: async (url) => {
      const response = await chrome.runtime.sendMessage({ type: "open-tab", url });
      if (!response?.ok) throw new Error(response?.error || "No se pudo abrir la pestaña.");
    },
    copyText: (text) => navigator.clipboard.writeText(text)
  });
}

const compassToggle = document.createElement("button");
compassToggle.className = "compass-toggle";
compassToggle.type = "button";
compassToggle.textContent = "Music Compass";
compassToggle.setAttribute("aria-expanded", "false");
compassToggle.setAttribute("aria-controls", compassPanel.id);
compassToggle.addEventListener("click", async () => {
  const open = compassPanel.hidden;
  compassPanel.hidden = !open;
  compassToggle.setAttribute("aria-expanded", String(open));
  compassToggle.textContent = open ? "Cerrar Music Compass" : "Music Compass";
  clearInterval(compassTimer);
  if (!open) {
    compassPanel.dispatchEvent(new Event("compass-hide"));
    return;
  }
  compassToggle.disabled = true;
  try {
    if (refreshCompass) {
      compassPanel.dispatchEvent(new Event("compass-show"));
    } else {
      refreshCompass = (await loadCompassPanel()) ?? (() => {});
    }
    refreshCompass();
    if (compassOnChat) {
      compassPanel.querySelector("#recommendation").focus();
    } else {
      compassTimer = setInterval(refreshCompass, 1000);
    }
  } catch (error) {
    console.warn("Music Compass", error);
    compassPanel.textContent = "No se pudo abrir Music Compass. Cerrá el panel y volvé a intentar.";
  } finally {
    compassToggle.disabled = false;
  }
});

compassRoot.append(compassStyle, compassPanel, compassToggle);
document.documentElement.append(compassHost);
