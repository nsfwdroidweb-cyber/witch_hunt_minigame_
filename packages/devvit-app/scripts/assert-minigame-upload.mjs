#!/usr/bin/env node
/** Fail deploy if the Devvit client is not the Graveyard minigame. */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "client");
const splashPath = join(dist, "splash.html");
const gamePath = join(dist, "game.html");
const graveyardPlay = join(dist, "graveyard", "play.js");

const errors = [];

if (!existsSync(graveyardPlay)) {
  errors.push("missing dist/client/graveyard/play.js — run npm run build from packages/devvit-app");
}

for (const [label, path] of [
  ["splash.html", splashPath],
  ["game.html", gamePath],
]) {
  if (!existsSync(path)) {
    errors.push(`missing ${label}`);
    continue;
  }
  const html = readFileSync(path, "utf8");
  if (!html.includes("graveyard/play.js")) {
    errors.push(`${label} does not load graveyard/play.js (still React circle client?)`);
  }
  if (!html.includes('id="btn-play"')) {
    errors.push(`${label} missing minigame Play button`);
  }
  if (!html.includes('id="touch-controls"')) {
    errors.push(`${label} missing touch controls`);
  }
  if (html.includes("Enter the circle") || html.includes("./default.js")) {
    errors.push(`${label} still references the 8-player circle UI`);
  }
}

for (const orphan of ["default.js", "game.js"]) {
  if (existsSync(join(dist, orphan))) {
    errors.push(`${orphan} still in dist/client — run build again (minigame upload should not ship React bundles)`);
  }
}

if (errors.length) {
  console.error("[minigame-upload] REFUSED — wrong client for Reddit minigame:");
  for (const e of errors) console.error(`  - ${e}`);
  console.error("[minigame-upload] From packages/devvit-app: npm run build");
  process.exit(1);
}

console.log("[minigame-upload] OK — dist/client is Graveyard minigame only");