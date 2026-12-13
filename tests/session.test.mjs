import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setImmediate } from "node:timers/promises";
import vm from "node:vm";
import test from "node:test";
import { buildPrompt, chatUrl, searchUrl } from "../session.mjs";
import { mountDictation } from "../panel.mjs";

test("el micrófono alterna entre escuchar y detener, y deja editable el texto final", () => {
  let session;
  class Recognition extends EventTarget {
    start() { this.dispatchEvent(new Event("start")); }
    stop() { this.dispatchEvent(new Event("end")); }
    constructor() { super(); session = this; }
  }
  const button = new EventTarget();
  const attributes = new Map();
  button.setAttribute = (name, value) => attributes.set(name, value);
  const field = { value: "Algo bailable." };
  const status = {};
  const submit = {};

  mountDictation({ button, field, status, submit, Recognition, fallback: "" });
  button.dispatchEvent(new Event("click"));
  assert.equal(session.lang, "es-AR");
  assert.equal(attributes.get("aria-pressed"), "true");
  assert.equal(submit.disabled, true);
  const result = new Event("result");
  result.results = [
    { 0: { transcript: "De los ochenta." }, isFinal: true },
    { 0: { transcript: "Borrador" }, isFinal: false }
  ];
  session.dispatchEvent(result);
  assert.equal(field.value, "Algo bailable. De los ochenta. Borrador");
  button.dispatchEvent(new Event("click"));
  assert.equal(field.value, "Algo bailable. De los ochenta.");
  assert.equal(field.readOnly, false);
  assert.equal(submit.disabled, false);
  assert.equal(attributes.get("aria-pressed"), "false");
});

test("el prompt incluye la canción actual, la intención y los últimos 15 temas en orden", () => {
  const history = Array.from({ length: 16 }, (_, index) => ({ title: "Tema " + index, artist: "Artista" }));
  const prompt = buildPrompt({
    current: { title: "Africa", artist: "Toto" },
    history,
    intention: "  Más bailable  "
  });
  assert.match(prompt, /Africa — Toto/);
  assert.match(prompt, /Tema 1 — Artista[\s\S]+Tema 15 — Artista/);
  assert.doesNotMatch(prompt, /Tema 0 — Artista/);
  assert.match(prompt, /Más bailable\n/);
});

test("el enlace conserva la conversación y la búsqueda conserva el texto elegido", () => {
  const conversation = "https://chatgpt.com/c/example-id";
  assert.equal(chatUrl(conversation + "?utm_source=test"), conversation);
  assert.equal(chatUrl("https://chatgpt.com/g/g-p-project/c/example-id"), "https://chatgpt.com/g/g-p-project/c/example-id");
  assert.throws(() => chatUrl("https://chatgpt.com.example.org/c/example-id"));
  assert.throws(() => chatUrl("https://chatgpt.com/share/example-id"));
  const result = new URL(searchUrl("  Africa — Toto & amigos "));
  assert.equal(result.origin + result.pathname, "https://music.youtube.com/search");
  assert.equal(result.searchParams.get("q"), "Africa — Toto & amigos");
});

test("el prompt pide una transición gradual hasta el tema elegido, sin un límite rígido de pasos", () => {
  const prompt = buildPrompt({
    current: { title: "Wish You Were Here", artist: "Pink Floyd" },
    history: [],
    intention: "Quiero llegar a Pose de Daddy Yankee"
  });
  assert.match(prompt, /Wish You Were Here — Pink Floyd/);
  assert.match(prompt, /Quiero llegar a Pose de Daddy Yankee/);
  assert.match(prompt, /esa canción como último paso/);
  assert.match(prompt, /aunque necesites más de cinco temas/);
});

test("el detector descarta un salto rápido y registra un tema escuchado una sola vez", async () => {
  const messages = [];
  let tick;
  let clock = 0;
  let title = "Tema saltado";
  const video = { currentTime: 0, readyState: 4, playbackRate: 1, duration: 200 };
  const bar = {
    querySelector: (selector) => selector.startsWith(".title")
      ? { textContent: title }
      : { textContent: "Artista • Álbum", querySelector: () => null }
  };
  vm.runInNewContext(readFileSync(new URL("../player.js", import.meta.url), "utf8"), {
    document: {
      querySelector: (selector) => {
        if (selector === "ytmusic-player-bar") return bar;
        if (selector.startsWith("ytmusic-miniplayer")) return null;
        return video;
      }
    },
    performance: { now: () => clock },
    setInterval: (callback) => { tick = callback; },
    chrome: {
      storage: { local: { get: async () => ({}) }, onChanged: { addListener() {} } },
      runtime: {
        onMessage: { addListener() {} },
        sendMessage: async (message) => { messages.push(message); return { ok: true }; }
      }
    }
  });
  await setImmediate();

  function play(seconds) {
    for (let second = 0; second < seconds; second += 1) {
      clock += 1000;
      video.currentTime += 1;
      tick();
    }
  }

  play(4);
  title = "Africa";
  video.currentTime = 0;
  play(10);
  video.currentTime += 120;
  tick();
  assert.equal(messages.filter(({ type }) => type === "listened").length, 0);
  play(30);
  const listened = messages.filter(({ type }) => type === "listened");
  assert.equal(listened.length, 1);
  assert.equal(listened[0].track.title, "Africa");
  assert.equal(listened[0].track.artist, "Artista");
});

test("detecta el título y artista del minirreproductor actual", () => {
  let listener;
  const miniPlayer = {
    querySelector: (selector) => ({
      textContent: selector === ".ytmusicTrackInfoTitle"
        ? "Wish You Were Here"
        : "Pink Floyd • Wish You Were Here • 1975"
    })
  };
  vm.runInNewContext(readFileSync(new URL("../player.js", import.meta.url), "utf8"), {
    document: { querySelector: (selector) => selector === "ytmusic-miniplayer ytmusic-track-info" ? miniPlayer : null },
    chrome: {
      storage: { local: { get: () => ({ then() {} }) }, onChanged: { addListener() {} } },
      runtime: { onMessage: { addListener: (callback) => { listener = callback; } } }
    }
  });
  listener({ type: "read-track" }, {}, (track) => {
    assert.equal(track.title, "Wish You Were Here");
    assert.equal(track.artist, "Pink Floyd");
  });
});
