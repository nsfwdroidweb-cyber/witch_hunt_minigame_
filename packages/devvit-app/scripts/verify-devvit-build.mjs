#!/usr/bin/env node
/**
 * Post-build checks for Reddit WebView client artifacts.
 * Prints [WH-DEBUG-BUILD] lines; exits 1 when anything fails.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TAG = "[WH-DEBUG-BUILD]";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(appDir, "dist", "client");
const MIN_DEFAULT_BYTES = 200_000;
const MIN_GAME_BYTES = 200_000;

const errors = [];
const lines = [];

function ok(msg) {
  lines.push(`${TAG} OK   ${msg}`);
}
function fail(msg) {
  errors.push(msg);
  lines.push(`${TAG} ERR  ${msg}`);
}
function info(msg) {
  lines.push(`${TAG}      ${msg}`);
}

function gitRev() {
  try {
    const monoRepoBase = join(appDir, "..", "..");
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      cwd: monoRepoBase,
      encoding: "utf8",
    }).trim();
  } catch {
    return "unknown";
  }
}

function readBytes(path) {
  if (!existsSync(path)) return null;
  return readFileSync(path).length;
}

let lastVerifyAt = 0;
const DEFAULT_THROTTLE_MS = 1500;

export function verifyDevvitBuild({ quiet = false, throttleMs = DEFAULT_THROTTLE_MS } = {}) {
  if (throttleMs > 0 && Date.now() - lastVerifyAt < throttleMs) {
    return { ok: true, errors: [], lines: [], rev: gitRev(), skipped: true };
  }
  lastVerifyAt = Date.now();
  errors.length = 0;
  lines.length = 0;

  if (!existsSync(dist)) {
    if (!quiet) info("skip (no dist/client yet — server-only emit)");
    return { ok: true, errors: [], lines: [], rev: gitRev(), skipped: true };
  }

  const rev = gitRev();
  info(`git commit on disk: ${rev}`);
  info(`branch target: cursor/witch-hunt-docs-4676 (PR #1)`);

  const requiredHtml = ["splash.html", "game.html"];
  for (const name of requiredHtml) {
    const p = join(dist, name);
    if (existsSync(p)) ok(`${name} exists`);
    else fail(`missing ${name} (run vite build from packages/devvit-app)`);
  }

  const splashPathEarly = join(dist, "splash.html");
  const graveyardEntry =
    existsSync(splashPathEarly) &&
    readFileSync(splashPathEarly, "utf8").includes("graveyard/play.js");

  const defaultPath = join(dist, "default.js");
  const gamePath = join(dist, "game.js");
  const defaultBytes = readBytes(defaultPath);
  const gameBytes = readBytes(gamePath);

  if (graveyardEntry) {
    ok("splash.html is Graveyard Run minigame (skipping React bundle size checks)");
  } else if (defaultBytes == null) {
    if (!quiet) info("skip (default.js not in this emit)");
    return { ok: true, errors: [], lines, rev, skipped: true };
  } else {
    info(`default.js size: ${defaultBytes} bytes`);
    if (defaultBytes >= MIN_DEFAULT_BYTES) ok("default.js is single-file bundle (~300KB)");
    else fail(`default.js too small (${defaultBytes}B) — jsx-runtime chunk likely not inlined; wait for [bundle-devvit-entries] after watch rebuild`);
    const body = readFileSync(defaultPath, "utf8");
    const chunkImport =
      /from\s*["']\.\/(?:jsx-runtime|match-audio)\.js["']|import\s*["']\.\/(?:jsx-runtime|match-audio)\.js["']/;
    if (chunkImport.test(body)) {
      fail("default.js still imports split chunks (jsx-runtime / match-audio)");
    } else ok("default.js is self-contained (no chunk imports)");
    if (/^\s*import\s+[\w*{]/m.test(body.slice(0, 2000))) {
      fail("default.js still has top-level ESM import statements");
    } else ok("default.js is IIFE (no top-level import)");
  }

  const splashPath = splashPathEarly;
  if (existsSync(splashPath)) {
    const splash = readFileSync(splashPath, "utf8");
    if (graveyardEntry) {
      if (!splash.includes('id="btn-mute"')) fail("graveyard splash missing always-visible mute control");
      else ok("graveyard splash has mute control");
      if (!splash.includes('id="touch-controls"')) fail("graveyard splash missing touch controls");
      else ok("graveyard splash has touch controls");
      if (!splash.includes("graveyard/play.js")) fail("graveyard splash missing play.js entry");
      else ok("graveyard splash loads play.js");
    } else {
      if (splash.includes('type="module"') || splash.includes('src="/default.js"')) {
        fail("splash.html still uses module script or absolute /default.js");
      } else ok("splash.html uses defer ./default.js");
      if (splash.includes("modulepreload")) fail("splash.html still has modulepreload links");
      else ok("splash.html has no modulepreload");
      if (!splash.includes("wh-inline-styles")) fail("splash.html missing inlined CSS");
      else ok("splash.html inlines CSS");
    }
  } else fail("missing splash.html");

  const graveyardJs = join(dist, "graveyard", "play.js");
  if (!existsSync(graveyardJs)) info("graveyard/ not copied yet (copy-graveyard-minigame runs after Vite)");
  else ok("graveyard/play.js exists");
  if (existsSync(join(dist, "graveyard"))) {
    const walk = (dir) => {
      let n = 0;
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        const st = statSync(p);
        n += st.isDirectory() ? walk(p) : st.size;
      }
      return n;
    };
    const bytes = walk(join(dist, "graveyard"));
    info(`graveyard/ size: ${(bytes / 1024 / 1024).toFixed(1)} MiB`);
    if (bytes > 28_000_000) fail("graveyard/ is too large for the 32MB Devvit bundle");
    else ok("graveyard/ fits the Devvit bundle budget");
  }

  if (!graveyardEntry) {
    if (gameBytes == null) fail("missing game.js");
    else {
      info(`game.js size: ${gameBytes} bytes`);
      if (gameBytes >= MIN_GAME_BYTES) ok("game.js is single-file bundle (~300KB)");
      else fail(`game.js too small (${gameBytes}B)`);
    }
  } else ok("game.html mirrors graveyard splash (no React game.js bundle required)");

  for (const orphan of ["jsx-runtime.js", "match-audio.js"]) {
    if (existsSync(join(dist, orphan))) fail(`${orphan} still present (WebView may fail to load it)`);
    else ok(`${orphan} removed`);
  }

  const stamp = {
    gitRev: rev,
    checkedAt: new Date().toISOString(),
    defaultBytes,
    gameBytes,
  };
  writeFileSync(join(dist, "wh-build-stamp.json"), JSON.stringify(stamp, null, 2));
  ok("wrote dist/client/wh-build-stamp.json");

  if (!quiet) {
    for (const line of lines) console.log(line);
  }
  if (errors.length) {
    console.error(`${TAG} FAILED with ${errors.length} error(s):`);
    for (const e of errors) console.error(`${TAG}   - ${e}`);
    return { ok: false, errors, lines, rev, stamp };
  }
  console.log(`${TAG} All checks passed. Safe to npm run dev / playtest.`);
  return { ok: true, errors, lines, rev, stamp };
}

const isMain =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === process.argv[1].replace(/\\/g, "/");
if (isMain) {
  const result = verifyDevvitBuild();
  process.exit(result.ok ? 0 : 1);
}