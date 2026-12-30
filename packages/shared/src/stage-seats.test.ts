import { describe, expect, it } from "vitest";
import {
  displaySeatIndex,
  STAGE_SEAT_ANCHORS,
  stageSeatPixel,
} from "./constants.js";

describe("stage seat anchors", () => {
  it("maps engine 0–7 to display seats 1–8", () => {
    expect(displaySeatIndex(0)).toBe(1);
    expect(displaySeatIndex(7)).toBe(8);
  });

  it("seat 8 (S purple) is south on stage, not hub center", () => {
    const { x, y, displaySeat } = stageSeatPixel(7, 1024, 576);
    expect(displaySeat).toBe(8);
    expect(STAGE_SEAT_ANCHORS[8].y).toBeGreaterThan(0.7);
    expect(y).toBeGreaterThan(576 * 0.7);
    const hubY = 576 * 0.56;
    expect(y - hubY).toBeGreaterThan(50);
    expect(STAGE_SEAT_ANCHORS[8].x).toBeGreaterThan(0.5);
    expect(Math.abs(x - STAGE_SEAT_ANCHORS[8].x * 1024)).toBeLessThan(2);
  });
});