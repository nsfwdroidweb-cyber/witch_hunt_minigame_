#!/usr/bin/env node
/** Entry point for devvit.json "scripts.build" — must log clearly in playtest CMD. */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
console.log("[WH-BUILD] devvit playtest build starting…");
const r = spawnSync("npm", ["run", "build"], { cwd: appDir, stdio: "inherit", shell: true });
process.exit(r.status ?? 1);