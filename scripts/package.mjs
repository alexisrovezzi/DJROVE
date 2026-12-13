import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const commit = git("rev-parse", "HEAD");
const { version } = JSON.parse(git("show", "HEAD:manifest.json"));
const metadata = JSON.stringify({ commit, version }, null, 2) + "\n";

if (process.argv.includes("--metadata")) {
  if (git("status", "--porcelain")) throw new Error("Guardá los cambios en Git antes de identificar esta copia.");
  writeFileSync(join(root, "build-info.json"), metadata);
} else {
  const temp = mkdtempSync(join(tmpdir(), "djrove-package-"));
  try {
    const buildInfo = join(temp, "build-info.json");
    writeFileSync(buildInfo, metadata);
    mkdirSync(join(root, "dist"), { recursive: true });
    const zip = join(root, "dist", `DJROVE-${version}-${commit.slice(0, 7)}.zip`);
    git("archive", "--format=zip", `--output=${zip}`, `--add-file=${buildInfo}`, "HEAD", "--",
      "manifest.json", "background.js", "floating.js", "player.js", "panel-keyboard.js",
      "panel.mjs", "popup.html", "popup.css", "popup.mjs", "queue-actions.js", "queue-actions.css",
      "session.mjs", "updates.mjs", "README.md");
    console.log(zip);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
