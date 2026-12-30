#!/usr/bin/env node
/**
 * Fails fast when devvit init left witch-hunt-online@0.0.0 (no WH-BUILD / no WebView bundle).
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgPath = join(appDir, "package.json");
const vitePath = join(appDir, "vite.config.ts");
const devvitPath = join(appDir, "devvit.json");

function fail(msg, fix) {
  console.error(`[WH-BUILD] ERROR: ${msg}`);
  console.error(fix);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
const wrongName = pkg.name !== "@witch-hunt/devvit-app";
const missingPrebuild = !pkg.scripts?.prebuild?.includes("print-build-banner");

if (wrongName || missingPrebuild) {
  fail(
    `Wrong package.json (${pkg.name}@${pkg.version}). This is NOT the monorepo Devvit build.`,
    [
      "Fix (from top-level Witch_Hunt_Game clone):",
      "  git fetch origin",
      "  git checkout cursor/witch-hunt-docs-4676",
      "  git pull origin cursor/witch-hunt-docs-4676",
      "  git checkout origin/cursor/witch-hunt-docs-4676 -- packages/devvit-app/package.json packages/devvit-app/vite.config.ts packages/devvit-app/devvit.json",
      "Or from packages\\devvit-app:",
      "  npm run repair:package",
      "Then: npm install && npm run build (must see [WH-BUILD] and [WH-DEBUG-BUILD] All checks passed)",
    ].join("\n")
  );
}

if (!existsSync(vitePath) || !readFileSync(vitePath, "utf8").includes("bundleDevvitEntriesPlugin")) {
  fail("vite.config.ts missing WebView bundle plugin.", "git pull and restore packages/devvit-app/vite.config.ts from branch cursor/witch-hunt-docs-4676");
}

if (!existsSync(devvitPath) || !readFileSync(devvitPath, "utf8").includes("devvit-playtest-build.mjs")) {
  fail("devvit.json missing playtest build hook.", "git pull and restore packages/devvit-app/devvit.json from branch cursor/witch-hunt-docs-4676");
}