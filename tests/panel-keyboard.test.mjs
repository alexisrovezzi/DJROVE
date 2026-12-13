import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

test("el pegado del panel conserva la acción nativa y no llega al sitio", () => {
  const handlers = new Map();
  const host = {};
  const source = readFileSync(new URL("../panel-keyboard.js", import.meta.url), "utf8");
  vm.runInNewContext(source + "\ncompassKeyboardHosts.add(host);", {
    host,
    window: {
      addEventListener(type, listener, capture) {
        assert.equal(capture, true);
        handlers.set(type, listener);
      }
    }
  });

  let stopped = false;
  const paste = handlers.get("paste");
  paste({
    composedPath: () => [host],
    stopImmediatePropagation: () => { stopped = true; },
    preventDefault: () => assert.fail("El navegador debe poder pegar el texto")
  });
  assert.equal(stopped, true);

  paste({
    composedPath: () => [{}],
    stopImmediatePropagation: () => assert.fail("El pegado fuera del panel debe llegar al sitio")
  });
});
