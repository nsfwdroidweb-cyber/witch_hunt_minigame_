import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

/** Run esbuild inliner after every Vite emit (including `vite build --watch`). */
export function bundleDevvitEntriesPlugin(): Plugin {
  const script = join(dirname(fileURLToPath(import.meta.url)), "bundle-devvit-entries.mjs");
  return {
    name: "bundle-devvit-entries",
    closeBundle() {
      const envName = this.environment?.name;
      if (envName && envName !== "client") return;
      const r = spawnSync(process.execPath, [script], { stdio: "inherit" });
      if (r.status !== 0) {
        throw new Error("bundle-devvit-entries failed");
      }
      const graveyard = join(dirname(fileURLToPath(import.meta.url)), "copy-graveyard-minigame.mjs");
      const g = spawnSync(process.execPath, [graveyard], { stdio: "inherit" });
      if (g.status !== 0) {
        throw new Error("copy-graveyard-minigame failed");
      }
      const verify = join(dirname(fileURLToPath(import.meta.url)), "verify-devvit-build.mjs");
      const v = spawnSync(process.execPath, [verify], { stdio: "inherit" });
      if (v.status !== 0) {
        throw new Error("verify-devvit-build failed");
      }
    },
  };
}