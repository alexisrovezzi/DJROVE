import { mountPanel } from "./panel.mjs";

async function readCurrent() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) {
    try {
      const track = await chrome.tabs.sendMessage(tab.id, { type: "read-track" });
      if (track) return track;
      if (track === null) return null;
    } catch {
      // The popup is also available on tabs without the player script.
    }
  }

  const tracks = await chrome.storage.session.get();
  return Object.values(tracks)
    .filter((entry) => entry.track)
    .sort((first, second) => second.updatedAt - first.updatedAt)[0]?.track ?? null;
}


mountPanel(document, {
  readCurrent,
  copyText: (text) => navigator.clipboard.writeText(text)
});
