export const releasePage = "https://github.com/alexisrovezzi/DJROVE/releases";
const api = "https://api.github.com/repos/alexisrovezzi/DJROVE";
const cacheKey = "updateCheck";
const hour = 60 * 60 * 1000;
const shaPattern = /^[a-f0-9]{40}$/;

export function createUpdateCheck({ storage, request = fetch, installedCommit, now = Date.now }) {
  let pending;

  async function check(force) {
    const commit = await installedCommit();
    const stored = (await storage.get(cacheKey))[cacheKey];
    const cache = stored?.commit === commit ? stored : undefined;
    if (!force && cache && now() - cache.at < hour) return cache;

    const signal = AbortSignal.timeout(10000);
    const at = now();
    async function get(route) {
      const response = await request(api + route, {
        signal, credentials: "omit", headers: { Accept: "application/vnd.github+json" }
      });
      if (!response.ok) throw new Error("GitHub respondió con el código " + response.status + ".");
      return response.json();
    }

    async function* pages(route) {
      const separator = route.includes("?") ? "&" : "?";
      for (let page = 1; ; page += 1) {
        const entries = await get(route + separator + "per_page=100&page=" + page);
        yield entries;
        if (entries.length < 100) return;
      }
    }

    try {
      const candidates = new Map();
      for await (const releases of pages("/releases")) {
        for (const release of releases) {
          const hash = release.tag_name?.slice(4);
          if (!release.prerelease || release.draft || release.tag_name !== "dev-" + hash || !shaPattern.test(hash)) continue;
          const pattern = new RegExp(`^DJROVE-\\d+\\.\\d+\\.\\d+(?:\\.\\d+)?-${hash.slice(0, 7)}\\.zip$`);
          const asset = release.assets?.find((item) =>
            item.state === "uploaded" && pattern.test(item.name)
            && item.browser_download_url === `${releasePage}/download/${release.tag_name}/${item.name}`
          );
          if (asset) candidates.set(hash, asset.browser_download_url);
        }
      }

      let publication;
      if (candidates.size) {
        for await (const commits of pages("/commits?sha=main")) {
          const newest = commits.find(({ sha }) => candidates.has(sha));
          if (newest) {
            publication = { sha: newest.sha, download: candidates.get(newest.sha) };
            break;
          }
        }
      }

      let status = "unavailable";
      if (publication) {
        if (!shaPattern.test(commit)) status = "unknown";
        else if (publication.sha === commit) status = "identical";
        else {
          const comparison = await get(`/compare/${commit}...${publication.sha}`);
          status = ({ ahead: "available", behind: "ahead", diverged: "diverged", identical: "identical" })[comparison.status] || "unknown";
        }
      }
      const result = { commit, at, status, publication, error: "" };
      await storage.set({ [cacheKey]: result });
      return result;
    } catch (error) {
      const result = { ...cache, commit, at, error: error.message };
      await storage.set({ [cacheKey]: result });
      return result;
    }
  }

  return (force = false) => {
    pending ??= check(force).finally(() => { pending = undefined; });
    return pending;
  };
}
