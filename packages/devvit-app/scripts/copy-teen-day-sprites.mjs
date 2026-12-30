#!/usr/bin/env node
/** Sync flat teen *_day.png assets from client public → devvit public (Windows + Unix). */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import "./assert-monorepo-build.mjs";

const pkg = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(pkg, "..", "client", "public", "assets", "teens");
const destDir = join(pkg, "public", "assets", "teens");

function daySpritesIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith("_day.png"));
}

const destExisting = daySpritesIn(destDir);
if (!existsSync(srcDir)) {
  if (destExisting.length > 0) {
    console.log(
      `[copy-teen-day-sprites] source missing; using ${destExisting.length} file(s) already in public/assets/teens`
    );
    process.exit(0);
  }
  console.error(`[copy-teen-day-sprites] missing source: ${srcDir}`);
  process.exit(1);
}

mkdirSync(destDir, { recursive: true });
const files = daySpritesIn(srcDir);
if (files.length === 0) {
  if (destExisting.length > 0) process.exit(0);
  console.error("[copy-teen-day-sprites] no *_day.png in source");
  process.exit(1);
}

for (const name of files) {
  copyFileSync(join(srcDir, name), join(destDir, name));
}
console.log(`[copy-teen-day-sprites] synced ${files.length} file(s) → public/assets/teens`);