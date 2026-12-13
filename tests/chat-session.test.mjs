import assert from "node:assert/strict";
import test from "node:test";

test("vincula el primer chat y vuelve a su pestaña, o recupera su URL si se cerró", async () => {
  const local = {};
  const session = {};
  const tabs = new Map();
  const opened = [];
  const focused = [];
  let handleMessage;

  function storage(data) {
    return {
      get: async (key) => ({ [key]: data[key] }),
      set: async (values) => { Object.assign(data, values); },
      remove: async (key) => { delete data[key]; }
    };
  }

  globalThis.chrome = {
    runtime: { onMessage: { addListener: (listener) => { handleMessage = listener; } } },
    storage: { local: storage(local), session: storage(session) },
    tabs: {
      query: async () => Array.from(tabs.values()),
      create: async ({ url }) => {
        const tab = { id: 100 + opened.length, windowId: 1, url };
        opened.push(url);
        tabs.set(tab.id, tab);
        return tab;
      },
      sendMessage: async (id, message) => {
        assert.equal(message.type, "chat-location");
        return tabs.get(id).url;
      },
      update: async (id) => { focused.push(id); },
      onRemoved: { addListener() {} },
      onUpdated: { addListener() {} }
    },
    windows: { update: async () => {} }
  };

  try {
    await import("../background.js");
    const music = { url: "https://music.youtube.com/", tab: { id: 50 } };
    const send = (message, sender) => new Promise((resolve) => {
      assert.equal(handleMessage(message, sender, resolve), true);
    });

    assert.deepEqual(await send({ type: "open-chat" }, music), { ok: true });
    assert.equal(session.musicTabId, 50);
    assert.deepEqual(opened, ["https://chatgpt.com/"]);

    const url = "https://chatgpt.com/c/music-session";
    tabs.get(100).url = url;
    await send({ type: "chat-location-changed", url }, { url, tab: { id: 100 } });
    assert.equal(local.conversation, url);

    await send({ type: "open-chat" }, music);
    assert.deepEqual(focused, [100]);
    assert.equal(opened.length, 1);

    tabs.delete(100);
    await send({ type: "open-chat" }, music);
    assert.deepEqual(opened, ["https://chatgpt.com/", url]);
    assert.equal(session.chatTabId, 101);
  } finally {
    delete globalThis.chrome;
  }
});
