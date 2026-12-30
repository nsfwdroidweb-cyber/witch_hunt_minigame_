#!/usr/bin/env node
/**
 * After Vite, replace the inline splash with Graveyard Run.
 * Vite only bundles splash.tsx / game.tsx. The minigame is a static page,
 * so it is copied into dist/client and the feed entry (splash.html) is that page.
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(appDir, "../client/public/witch-play");
const clientDist = join(appDir, "dist/client");
const dest = join(clientDist, "graveyard");

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(srcDir, dest, { recursive: true });

const playPath = join(dest, "play.js");
let play = readFileSync(playPath, "utf8");
for (const folder of ["gifs", "layers", "boss", "fx", "audio"]) {
  play = play.replaceAll(`./${folder}/`, `./graveyard/${folder}/`);
}
writeFileSync(playPath, play);

let page = readFileSync(join(srcDir, "index.html"), "utf8");
page = page.replace('src="./play.js"', 'src="./graveyard/play.js"');
const splashPath = join(clientDist, "splash.html");
if (existsCopiedSplash(splashPath)) {
  writeFileSync(join(clientDist, "circle.html"), readFileSync(splashPath));
}
writeFileSync(splashPath, page);
writeFileSync(join(clientDist, "game.html"), page);
rmSync(join(clientDist, "assets", "teens"), { recursive: true, force: true });

/** Drop React circle client so Devvit cannot ship the wrong post UI. */
for (const name of ["default.js", "game.js", "default.js.map", "game.js.map"]) {
  rmSync(join(clientDist, name), { force: true });
}
for (const suffix of [".bundled.js", ".bundled.js.map"]) {
  rmSync(join(clientDist, `default${suffix}`), { force: true });
  rmSync(join(clientDist, `game${suffix}`), { force: true });
}

console.log("[graveyard] splash.html and game.html are Graveyard Run; assets in dist/client/graveyard/");

function existsCopiedSplash(path) {
  try {
    return readFileSync(path, "utf8").includes("default.js");
  } catch {
    return false;
  }
}
