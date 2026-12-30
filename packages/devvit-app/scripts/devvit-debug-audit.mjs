#!/usr/bin/env node
/**
 * Extensive local debug audit (no Reddit). Exits 1 on any failure.
 * Run: npm run debug:audit (from packages/devvit-app)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const TAG = "[WH-DEBUG-AUDIT]";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(appDir, "dist", "client");
const publicTeens = join(appDir, "public", "assets", "teens");
const distTeens = join(dist, "assets", "teens");

const errors = [];
const ok = (msg) => console.log(`${TAG} OK   ${msg}`);
const fail = (msg) => {
  errors.push(msg);
  console.error(`${TAG} ERR  ${msg}`);
};
const info = (msg) => console.log(`${TAG}      ${msg}`);

function countPng(dir) {
  if (!existsSync(dir)) return 0;
  return readdirSync(dir).filter((n) => n.endsWith("_day.png")).length;
}

info("=== Devvit rebuild audit ===");

// Build artifacts
if (!existsSync(join(dist, "default.js"))) fail("missing dist/client/default.js — run npm run build");
else ok("default.js present");

const defaultJs = existsSync(join(dist, "default.js"))
  ? readFileSync(join(dist, "default.js"), "utf8")
  : "";
if (defaultJs.length < 200_000) fail(`default.js too small (${defaultJs.length}B)`);
else ok(`default.js bundled (${Math.round(defaultJs.length / 1024)}KB)`);

const splash = existsSync(join(dist, "splash.html"))
  ? readFileSync(join(dist, "splash.html"), "utf8")
  : "";
if (splash.includes('src="/default.js"') || splash.includes('type="module"')) {
  fail("splash.html still uses module or absolute default.js");
} else if (splash.includes('defer src="./default.js"')) ok("splash.html uses defer ./default.js");
else fail("splash.html missing defer ./default.js");

if (splash.includes("wh-inline-styles")) ok("splash inlines CSS");
else fail("splash missing inlined CSS");

// Sprites
const pubCount = countPng(publicTeens);
const distCount = countPng(distTeens);
info(`teen day sprites: public=${pubCount} dist=${distCount}`);
if (pubCount < 96) fail(`expected >=96 teen sprites in public (got ${pubCount})`);
else ok("public/assets/teens populated");
if (distCount < pubCount) fail(`dist missing sprites (dist ${distCount} < public ${pubCount})`);
else ok("dist/client/assets/teens copied");

const sample = join(distTeens, "t01_seat01_day.png");
if (!existsSync(sample)) fail("missing sample sprite t01_seat01_day.png in dist");
else ok("sample sprite file exists in dist");

// Source: relative-friendly sprite URLs in SeatRing
const seatRing = readFileSync(join(appDir, "src", "client", "SeatRing.tsx"), "utf8");
if (seatRing.includes("`/${teenSpriteKey")) {
  fail("SeatRing still uses absolute /assets sprite URLs (WebView may 404)");
} else if (seatRing.includes("./${teenSpriteKey") || seatRing.includes("`./${teenSpriteKey")) {
  ok("SeatRing uses relative sprite paths");
} else fail("SeatRing sprite path pattern not verified");

// devvit.json
const devvit = JSON.parse(readFileSync(join(appDir, "devvit.json"), "utf8"));
const domains = devvit.permissions?.http?.domains ?? [];
if (domains.length === 0 && !devvit.permissions?.http) {
  ok("no outbound http domains (website chat bridge removed)");
} else fail("devvit.json still lists outbound http domains");

// Audio
for (const f of ["menu-click.wav", "chat-pop.wav"]) {
  const p = join(dist, "audio", f);
  if (existsSync(p)) ok(`audio/${f} in dist`);
  else fail(`missing dist/audio/${f}`);
}

// Unit tests
info("running vitest (packages/**/*.test.ts)…");
try {
  execFileSync("npm", ["test", "--", "packages/devvit-app"], {
    cwd: join(appDir, "..", ".."),
    stdio: "inherit",
    shell: true,
  });
  ok("vitest devvit-app tests passed");
} catch {
  fail("vitest failed — fix unit/game-loop tests");
}

if (errors.length) {
  console.error(`${TAG} FAILED: ${errors.length} issue(s)`);
  process.exit(1);
}
console.log(`${TAG} All local audits passed. Reddit playtest still required for WebView UI.`);