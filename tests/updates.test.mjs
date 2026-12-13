import assert from "node:assert/strict";
import test from "node:test";
import { createUpdateCheck, releasePage } from "../updates.mjs";

test("solo ofrece ZIPs publicados en main y compara el commit, aunque coincida la versión", async () => {
  const installed = "a".repeat(40);
  const newer = "b".repeat(40);
  const other = "c".repeat(40);
  const cache = {};
  const calls = [];
  function release(sha) {
    const tag = "dev-" + sha;
    const name = "DJROVE-0.9.0-" + sha.slice(0, 7) + ".zip";
    return {
      prerelease: true, tag_name: tag,
      assets: [{ name, state: "uploaded", browser_download_url: `${releasePage}/download/${tag}/${name}` }]
    };
  }
  const check = createUpdateCheck({
    storage: {
      get: async (key) => ({ [key]: cache[key] }),
      set: async (values) => Object.assign(cache, values)
    },
    installedCommit: async () => installed,
    request: async (url, options) => {
      assert.equal(options.credentials, "omit");
      const path = new URL(url).pathname;
      calls.push(path);
      const result = path.endsWith("/releases") ? [release(other), release(newer)]
        : path.endsWith("/commits") ? [{ sha: newer }, { sha: installed }]
          : { status: "ahead" };
      return { ok: true, json: async () => result };
    }
  });
  const result = await check();
  assert.equal(result.status, "available");
  assert.equal(result.publication.sha, newer);
  assert.equal(result.publication.download, release(newer).assets[0].browser_download_url);
  assert.match(calls[2], new RegExp(`${installed}\\.\\.\\.${newer}$`));
  assert.deepEqual(await check(), result);
  assert.equal(calls.length, 3);
  await check(true);
  assert.equal(calls.length, 6);
});
