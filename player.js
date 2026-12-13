const sampleInterval = 1000;
const listeningThreshold = 15;
let current = null;
let attempt = null;
let lastSample = null;
let startedAt = 0;

function readTrack() {
  const bar = document.querySelector("ytmusic-player-bar");
  const miniPlayer = document.querySelector("ytmusic-miniplayer ytmusic-track-info");
  const miniTitle = miniPlayer?.querySelector(".ytmusicTrackInfoTitle")?.textContent.trim();
  const title = miniTitle || bar?.querySelector(".title.ytmusic-player-bar")?.textContent.trim();
  if (!title) return null;

  const subtitle = miniTitle
    ? miniPlayer.querySelector(".ytmusicTrackInfoByline")
    : bar?.querySelector(".byline.ytmusic-player-bar");
  const artist = (!miniTitle && subtitle?.querySelector('a[href^="/channel/"], a[href^="/browse/"]')?.textContent.trim())
    || subtitle?.textContent.split(/[•·]/)[0].trim()
    || "";
  return { title, artist };
}

function send(message) {
  return chrome.runtime.sendMessage(message).then((response) => {
    if (!response?.ok) throw new Error(response?.error || "Music Compass no respondió.");
  });
}

function sample() {
  const track = readTrack();
  const media = document.querySelector("#movie_player video") || document.querySelector("video");
  const key = track ? JSON.stringify(track) : "";
  const now = performance.now();
  const time = media?.currentTime;
  const playing = Boolean(media && !media.paused && !media.seeking && !media.ended && media.readyState >= 2);

  if (current !== key) {
    current = key;
    attempt = null;
    send({ type: "current", track }).catch(() => {
      if (current === key) current = null;
    });
  }

  if (!track || !media) {
    lastSample = null;
    return;
  }

  // A return to the start after the end counts as another play.
  const restarted = lastSample?.media === media && time < 2
    && Number.isFinite(media.duration) && lastSample.time >= media.duration - 2;
  if (!attempt || attempt.media !== media || restarted) {
    attempt = { media, elapsed: 0, recorded: false };
    lastSample = null;
  }

  if (playing && lastSample?.playing) {
    const wallSeconds = (now - lastSample.now) / 1000;
    const mediaSeconds = time - lastSample.time;
    const expected = wallSeconds * media.playbackRate;
    if (wallSeconds < 5 && mediaSeconds > 0 && Math.abs(mediaSeconds - expected) < 0.65) {
      attempt.elapsed += wallSeconds;
    }
  }
  lastSample = { media, time, now, playing };

  if (attempt.elapsed >= listeningThreshold && !attempt.recorded) {
    const play = attempt;
    play.recorded = true;
    send({ type: "listened", track, startedAt }).catch(() => { play.recorded = false; });
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.startedAt) {
    startedAt = changes.startedAt.newValue;
    if (attempt) attempt.elapsed = 0;
    lastSample = null;
  }
});

async function searchMusic(query) {
  const matches = () => {
    const url = new URL(location.href);
    return url.pathname === "/search" && url.searchParams.get("q") === query;
  };
  if (matches()) return true;

  const input = document.querySelector("ytmusic-search-box input");
  if (!input || !query) return false;
  input.focus();
  input.value = query;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  const enter = { key: "Enter", code: "Enter", keyCode: 13, bubbles: true, cancelable: true };
  input.dispatchEvent(new KeyboardEvent("keydown", enter));
  input.dispatchEvent(new KeyboardEvent("keypress", enter));
  input.dispatchEvent(new KeyboardEvent("keyup", enter));

  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (matches()) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return matches();
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type === "read-track") reply(readTrack());
  if (message.type === "search-music") {
    searchMusic(message.query).then((ok) => reply({ ok }), () => reply({ ok: false }));
    return true;
  }
});

chrome.storage.local.get("startedAt").then((stored) => {
  startedAt = Math.max(startedAt, stored.startedAt ?? 0);
  sample();
  setInterval(sample, sampleInterval);
});
