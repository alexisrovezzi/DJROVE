import { chatUrl } from "./session.mjs";
import { createUpdateCheck } from "./updates.mjs";

let pending = Promise.resolve();
const installedCommit = () => fetch(chrome.runtime.getURL("build-info.json"))
  .then((response) => response.ok ? response.json() : {})
  .then(({ commit }) => commit || "")
  .catch(() => "");
const checkForUpdates = createUpdateCheck({ storage: chrome.storage.local, installedCommit });

function conversationUrl(url) {
  try {
    return chatUrl(url || "");
  } catch {
    return "";
  }
}

async function focusTab(tab) {
  await chrome.tabs.update(tab.id, { active: true });
  await chrome.windows.update(tab.windowId, { focused: true });
}

async function chatLocation(tab) {
  return await chrome.tabs.sendMessage(tab.id, { type: "chat-location" }).catch(() => undefined)
    || tab.pendingUrl || tab.url || "";
}

async function openChat(musicTabId) {
  if (musicTabId != null) await chrome.storage.session.set({ musicTabId });
  const [{ conversation = "" }, { chatTabId }, tabs] = await Promise.all([
    chrome.storage.local.get("conversation"),
    chrome.storage.session.get("chatTabId"),
    chrome.tabs.query({})
  ]);
  const trackedTab = tabs.find((tab) => tab.id === chatTabId);
  const target = conversationUrl(conversation);
  if (trackedTab) {
    const location = await chatLocation(trackedTab);
    const current = conversationUrl(location);
    const isChat = location.startsWith("https://chatgpt.com/");
    if ((target && current === target) || (!target && (isChat || (!location && trackedTab.status === "loading")))) {
      if (!target && current) await chrome.storage.local.set({ conversation: current });
      await focusTab(trackedTab);
      return;
    }
  }

  if (target) {
    for (const tab of tabs) {
      if (tab.id === chatTabId || conversationUrl(await chatLocation(tab)) !== target) continue;
      await chrome.storage.session.set({ chatTabId: tab.id });
      await focusTab(tab);
      return;
    }
  }

  const tab = await chrome.tabs.create({ url: target || "https://chatgpt.com/" });
  await chrome.storage.session.set({ chatTabId: tab.id });
}

function queue(operation, reply) {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  result.then(() => reply({ ok: true }), (error) => reply({ error: error.message }));
  return true;
}

async function searchMusic(url) {
  const [{ musicTabId }, tabs] = await Promise.all([
    chrome.storage.session.get("musicTabId"),
    chrome.tabs.query({})
  ]);
  tabs.sort((first, second) => Number(second.id === musicTabId) - Number(first.id === musicTabId)
    || Number(Boolean(second.audible)) - Number(Boolean(first.audible)));

  for (const tab of tabs) {
    const track = await chrome.tabs.sendMessage(tab.id, { type: "read-track" }).catch(() => undefined);
    if (track === undefined) continue;

    const result = await chrome.tabs.sendMessage(tab.id, { type: "search-music", query: url.searchParams.get("q") });
    if (!result?.ok) throw new Error("YouTube Music no pudo buscar en la pestaña abierta. La reproducción sigue en esa pestaña.");
    await focusTab(tab);
    return;
  }

  await chrome.tabs.create({ url: url.href });
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const source = sender.url && new URL(sender.url).origin;
  if (message.type === "check-updates") {
    if (!["https://music.youtube.com", "https://chatgpt.com"].includes(source)
      && sender.url !== chrome.runtime.getURL("popup.html")) return;
    checkForUpdates(message.force === true).then(reply, (error) => reply({ error: error.message }));
    return true;
  }
  if (message.type === "open-chat" || message.type === "set-conversation") {
    const fromMusic = source === "https://music.youtube.com";
    if (!fromMusic && sender.url !== chrome.runtime.getURL("popup.html")) return;
    return queue(async () => {
      if (message.type === "open-chat") {
        await openChat(fromMusic ? sender.tab.id : undefined);
      } else {
        const conversation = chatUrl(message.url);
        await chrome.storage.session.remove("chatTabId");
        await chrome.storage.local.set({ conversation });
      }
    }, reply);
  }
  if (message.type === "chat-location-changed") {
    if (source !== "https://chatgpt.com" || !sender.tab) return;
    const url = conversationUrl(message.url);
    if (!url) return;
    return queue(async () => {
      const [{ chatTabId }, { conversation }] = await Promise.all([
        chrome.storage.session.get("chatTabId"),
        chrome.storage.local.get("conversation")
      ]);
      if (sender.tab.id === chatTabId && !conversation) {
        await chrome.storage.local.set({ conversation: url });
      }
    }, reply);
  }
  if (message.type === "open-tab") {
    const url = new URL(message.url);
    const fromChat = source === "https://chatgpt.com"
      && url.origin === "https://music.youtube.com" && url.pathname === "/search";
    if (!fromChat) return;
    searchMusic(url).then(() => reply({ ok: true }), (error) => reply({ error: error.message }));
    return true;
  }
  if (message.type === "current" || message.type === "listened") {
    if (!sender.url?.startsWith("https://music.youtube.com/")) return;
  } else if (message.type !== "reset") {
    return;
  }

  const receivedAt = Date.now();
  return queue(async () => {
    const { history = [], startedAt = 0 } = await chrome.storage.local.get(["history", "startedAt"]);
    if (message.type === "reset") {
      await chrome.storage.local.set({ history: [], startedAt: receivedAt });
      return;
    }
    if (message.type === "current") {
      await chrome.storage.session.set({ ["track-" + sender.tab.id]: { track: message.track, updatedAt: receivedAt } });
      return;
    }
    if (message.startedAt < startedAt) return;
    await chrome.storage.local.set({ history: [...history, message.track].slice(-100) });
  }, reply);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.session.remove("track-" + tabId).catch(console.warn);
});

chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status === "loading") {
    chrome.storage.session.remove("track-" + tabId).catch(console.warn);
  }
});
