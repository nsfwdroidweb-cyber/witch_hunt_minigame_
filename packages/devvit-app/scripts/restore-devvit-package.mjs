#!/usr/bin/env node
/** Restore package.json after `devvit init --force` overwrote it with witch-hunt-online@0.0.0. */
import { copyFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const template = join(appDir, "scripts", "devvit-package.template.json");
const target = join(appDir, "package.json");

copyFileSync(template, target);
const pkg = JSON.parse(readFileSync(target, "utf8"));
console.log(`[WH-BUILD] restored ${pkg.name}@${pkg.version} (do not commit unless you meant to change scripts)`);