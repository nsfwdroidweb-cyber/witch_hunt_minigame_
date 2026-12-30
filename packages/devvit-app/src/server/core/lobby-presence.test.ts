import { describe, expect, it } from "vitest";
import { lobbySeatGhostMs, shouldVacateLobbySeat } from "./lobby-presence.js";

describe("shouldVacateLobbySeat", () => {
  const ghostMs = 90_000;
  const now = 1_000_000;

  it("vacates when presence is missing", () => {
    expect(shouldVacateLobbySeat(null, now, ghostMs)).toBe(true);
  });

  it("vacates when last seen is older than ghost window", () => {
    expect(shouldVacateLobbySeat(now - ghostMs, now, ghostMs)).toBe(true);
    expect(shouldVacateLobbySeat(now - ghostMs - 1, now, ghostMs)).toBe(true);
  });

  it("keeps seat when heartbeat is recent", () => {
    expect(shouldVacateLobbySeat(now - ghostMs + 1, now, ghostMs)).toBe(false);
    expect(shouldVacateLobbySeat(now, now, ghostMs)).toBe(false);
  });
});

describe("lobbySeatGhostMs", () => {
  it("defaults to at least 90 seconds", () => {
    expect(lobbySeatGhostMs()).toBeGreaterThanOrEqual(90_000);
  });
});