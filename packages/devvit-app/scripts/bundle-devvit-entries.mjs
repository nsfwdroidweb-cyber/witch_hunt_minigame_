#!/usr/bin/env node
/**
 * Reddit inline WebView: one IIFE script per entry, relative URLs, CSS inlined, no extra chunks.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pkg = dirname(fileURLToPath(import.meta.url));
const dist = join(pkg, "..", "dist", "client");
const MIN_BUNDLED_BYTES = 200_000;
const KEEP_JS = new Set(["default.js", "game.js"]);

function needsBundle(entryPath) {
  if (!existsSync(entryPath)) return false;
  const src = readFileSync(entryPath, "utf8");
  if (src.length < MIN_BUNDLED_BYTES) return true;
  if (/jsx-runtime\.js|match-audio\.js/.test(src)) return true;
  if (/^\s*import\s+/m.test(src) || /from\s+["']\.\//.test(src)) return true;
  return false;
}

function bundleEntry(name) {
  const entry = join(dist, `${name}.js`);
  const out = join(dist, `${name}.bundled.js`);
  if (!existsSync(entry)) return;
  execFileSync(
    "npx",
    [
      "esbuild",
      entry,
      "--bundle",
      "--format=iife",
      "--platform=browser",
      "--target=es2020",
      `--outfile=${out}`,
    ],
    { stdio: "inherit" }
  );
  writeFileSync(entry, readFileSync(out));
  rmSync(out);
}

function readStyles() {
  const candidates = ["mount-shell.css", "match-audio.css", "witch-hunt.css"];
  for (const name of candidates) {
    const cssPath = join(dist, name);
    if (existsSync(cssPath)) return readFileSync(cssPath, "utf8");
  }
  for (const name of readdirSync(dist)) {
    if (name.endsWith(".css")) return readFileSync(join(dist, name), "utf8");
  }
  return "";
}

function patchHtml(htmlName, scriptBase) {
  const htmlPath = join(dist, htmlName);
  if (!existsSync(htmlPath)) return;
  let html = readFileSync(htmlPath, "utf8");
  const css = readStyles();

  html = html.replace(/\s*<link rel="modulepreload"[^>]*>\s*/g, "\n");
  html = html.replace(/\s*<link rel="stylesheet" crossorigin href="\/[^"]+">\s*/g, "\n");
  html = html.replace(/<script type="module" crossorigin src="\/[^"]+"><\/script>\s*/g, "");

  if (css && !html.includes("wh-inline-styles")) {
    html = html.replace(
      "</head>",
      `<style id="wh-inline-styles">${css}</style>\n  </head>`
    );
  }

  const scriptTag = `<script defer src="./${scriptBase}"></script>`;
  if (!html.includes(scriptTag)) {
    html = html.replace("</body>", `  ${scriptTag}\n  </body>`);
  }

  html = html.replace(/\ssrc="\/(default|game)\.js"/g, ' src="./$1.js"');
  writeFileSync(htmlPath, html);
}

function pruneExtraChunks() {
  for (const name of readdirSync(dist)) {
    if (!name.endsWith(".js") || KEEP_JS.has(name)) continue;
    rmSync(join(dist, name), { force: true });
    rmSync(join(dist, `${name}.map`), { force: true });
  }
  for (const orphan of ["jsx-runtime.js", "jsx-runtime.js.map", "match-audio.js", "match-audio.js.map"]) {
    rmSync(join(dist, orphan), { force: true });
  }
}

export function bundleDevvitEntries({ quiet = false } = {}) {
  let bundled = false;
  for (const name of ["default", "game"]) {
    const entry = join(dist, `${name}.js`);
    if (needsBundle(entry)) {
      bundleEntry(name);
      bundled = true;
    }
  }

  pruneExtraChunks();
  patchHtml("splash.html", "default.js");
  patchHtml("game.html", "game.js");

  const defaultBytes = existsSync(join(dist, "default.js"))
    ? readFileSync(join(dist, "default.js")).length
    : 0;

  if (defaultBytes < MIN_BUNDLED_BYTES) {
    console.warn(
      `[bundle-devvit-entries] warning: default.js is only ${defaultBytes} bytes; expected ~300KB IIFE bundle`
    );
  } else if (!quiet && bundled) {
    console.log(
      `[bundle-devvit-entries] WebView bundle OK (default ~${Math.round(defaultBytes / 1024)}KB IIFE, relative HTML)`
    );
  } else if (!quiet) {
    console.log(`[bundle-devvit-entries] HTML patch OK (relative script, CSS inlined)`);
  }
}

const isMain =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === process.argv[1].replace(/\\/g, "/");
if (isMain) {
  bundleDevvitEntries();
}