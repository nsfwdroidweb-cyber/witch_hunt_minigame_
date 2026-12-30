#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(appDir, "package.json"), "utf8"));
let rev = "unknown";
try {
  rev = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
    cwd: join(appDir, "..", ".."),
    encoding: "utf8",
  }).trim();
} catch {
  /* ignore */
}

console.log(
  `[WH-BUILD] ${pkg.name}@${pkg.version} git=${rev} — expect [WH-DEBUG-BUILD] after Vite finishes`
);
if (pkg.name === "witch-hunt-online" && pkg.version === "0.0.0") {
  console.warn(
    "[WH-BUILD] WARN: package name looks like bare devvit init. git pull cursor/witch-hunt-docs-4676 (expect @witch-hunt/devvit-app)."
  );
}