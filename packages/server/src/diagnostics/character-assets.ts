import fs from "node:fs";
import path from "node:path";

const TEEN_SLUGS = [
  "t01",
  "t02",
  "t03",
  "t04",
  "t05",
  "t06",
  "t07",
  "t08",
  "t09",
  "t10",
  "t11",
  "t12",
] as const;

const DISPLAY_SEATS = ["01", "02", "03", "04", "05", "06", "07", "08"] as const;

export type AssetFileReport = {
  urlPath: string;
  absolutePath: string;
  exists: boolean;
  bytes: number | null;
};

export type CharacterAssetsAudit = {
  ok: boolean;
  clientDistPath: string;
  teensDir: string;
  teensDirExists: boolean;
  summary: {
    daySpritesExpected: number;
    daySpritesPresent: number;
    silhouettesExpected: number;
    silhouettesPresent: number;
    roomBackgroundPresent: boolean;
  };
  samples: AssetFileReport[];
  missingDaySprites: string[];
  missingSilhouettes: string[];
};

function fileReport(
  clientDistPath: string,
  urlPath: string,
): AssetFileReport {
  const relative = urlPath.replace(/^\//, "");
  const absolutePath = path.join(clientDistPath, relative);
  try {
    const stat = fs.statSync(absolutePath);
    return {
      urlPath,
      absolutePath,
      exists: stat.isFile(),
      bytes: stat.isFile() ? stat.size : null,
    };
  } catch {
    return { urlPath, absolutePath, exists: false, bytes: null };
  }
}

/** Filesystem audit for teen day/silhouette sprites shipped in the Vite client dist. */
export function auditCharacterAssets(clientDistPath: string): CharacterAssetsAudit {
  const teensDir = path.join(clientDistPath, "assets", "teens");
  const teensDirExists = fs.existsSync(teensDir);
  const missingDaySprites: string[] = [];
  const missingSilhouettes: string[] = [];
  let dayPresent = 0;
  let silPresent = 0;

  for (const teen of TEEN_SLUGS) {
    for (const seat of DISPLAY_SEATS) {
      const dayName = `${teen}_seat${seat}_day.png`;
      const silName = `${teen}_seat${seat}_silhouette.png`;
      const dayPath = path.join(teensDir, dayName);
      const silPath = path.join(teensDir, silName);
      if (fs.existsSync(dayPath)) dayPresent += 1;
      else missingDaySprites.push(`/assets/teens/${dayName}`);
      if (fs.existsSync(silPath)) silPresent += 1;
      else missingSilhouettes.push(`/assets/teens/${silName}`);
    }
  }

  const expected = TEEN_SLUGS.length * DISPLAY_SEATS.length;
  const roomBg = fileReport(clientDistPath, "/ui-kit/intro-room-bg.jpg");
  const samples: AssetFileReport[] = [
    roomBg,
    fileReport(clientDistPath, "/assets/teens/t01_seat01_day.png"),
    fileReport(clientDistPath, "/assets/teens/t01_seat04_day.png"),
    fileReport(clientDistPath, "/assets/teens/t05_seat04_day.png"),
    fileReport(clientDistPath, "/assets/teens/t01_seat01_silhouette.png"),
  ];

  const ok = teensDirExists && dayPresent === expected && roomBg.exists;

  return {
    ok,
    clientDistPath,
    teensDir,
    teensDirExists,
    summary: {
      daySpritesExpected: expected,
      daySpritesPresent: dayPresent,
      silhouettesExpected: expected,
      silhouettesPresent: silPresent,
      roomBackgroundPresent: roomBg.exists,
    },
    samples,
    missingDaySprites: missingDaySprites.slice(0, 24),
    missingSilhouettes: missingSilhouettes.slice(0, 24),
  };
}