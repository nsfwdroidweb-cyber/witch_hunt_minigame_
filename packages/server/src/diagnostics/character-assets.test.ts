import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { auditCharacterAssets } from "./character-assets.js";

const cleanup: string[] = [];

afterEach(() => {
  for (const dir of cleanup) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  cleanup.length = 0;
});

function makeDistWithTeens(): string {
  const distPath = fs.mkdtempSync(path.join(os.tmpdir(), "wh-dist-"));
  cleanup.push(distPath);
  const teensDir = path.join(distPath, "assets", "teens");
  fs.mkdirSync(teensDir, { recursive: true });
  for (let t = 1; t <= 12; t++) {
    const teen = `t${String(t).padStart(2, "0")}`;
    for (let s = 1; s <= 8; s++) {
      const seat = String(s).padStart(2, "0");
      fs.writeFileSync(
        path.join(teensDir, `${teen}_seat${seat}_day.png`),
        "png",
      );
    }
  }
  fs.mkdirSync(path.join(distPath, "ui-kit"), { recursive: true });
  fs.writeFileSync(path.join(distPath, "ui-kit", "intro-room-bg.jpg"), "jpg");
  return distPath;
}

describe("auditCharacterAssets", () => {
  it("passes when all day sprites and room bg exist", () => {
    const dist = makeDistWithTeens();
    const report = auditCharacterAssets(dist);
    expect(report.ok).toBe(true);
    expect(report.summary.daySpritesPresent).toBe(96);
    expect(report.samples.find((s) => s.urlPath.includes("t01_seat01_day"))?.exists).toBe(
      true,
    );
  });

  it("fails when day sprites are missing", () => {
    const dist = makeDistWithTeens();
    fs.unlinkSync(path.join(dist, "assets", "teens", "t01_seat01_day.png"));
    const report = auditCharacterAssets(dist);
    expect(report.ok).toBe(false);
    expect(report.missingDaySprites[0]).toContain("t01_seat01_day.png");
  });
});