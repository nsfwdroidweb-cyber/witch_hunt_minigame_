import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { devvit } from "@devvit/start/vite";
import { defineConfig } from "vite";
import { bundleDevvitEntriesPlugin } from "./scripts/vite-bundle-devvit-entries.ts";

const appDir = dirname(fileURLToPath(import.meta.url));
const sharedDist = join(appDir, "..", "shared", "dist", "index.js");

function gitRevShort(): string {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      encoding: "utf8",
    }).trim();
  } catch {
    return "unknown";
  }
}

export default defineConfig({
  define: {
    __WH_BUILD_REV__: JSON.stringify(gitRevShort()),
  },
  resolve: {
    alias: existsSync(sharedDist)
      ? { "@witch-hunt/shared": sharedDist }
      : {},
  },
  plugins: [react(), devvit(), bundleDevvitEntriesPlugin()],
});