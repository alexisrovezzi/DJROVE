import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

test("cada acceso de cola ejecuta únicamente la acción del menú que abrió", async () => {
  const selected = [];
  let open = false;
  const menu = {
    isConnected: true,
    querySelector: () => ({ click() { open = true; } })
  };
  const items = ["Iniciar mix", "Reproducir a continuación", "Añadir a la cola"].map((textContent) => ({
    textContent,
    getBoundingClientRect: () => ({ width: 1, height: 1 }),
    getAttribute: () => null,
    click() { selected.push(textContent); open = false; }
  }));
  const source = readFileSync(new URL("../queue-actions.js", import.meta.url), "utf8");
  const context = vm.createContext({
    menu,
    location: { pathname: "/search", href: "https://music.youtube.com/search?q=The+Promise" },
    document: { querySelector: () => null, querySelectorAll: () => open ? items : [] },
    getComputedStyle: () => ({ visibility: "visible" }),
    MutationObserver: class { observe() {} }
  });
  await vm.runInContext(source + "\nrunQueueAction(menu, compassQueueActions[1]);", context);
  await vm.runInContext("runQueueAction(menu, compassQueueActions[0]);", context);
  assert.deepEqual(selected, ["Añadir a la cola", "Reproducir a continuación"]);
});
