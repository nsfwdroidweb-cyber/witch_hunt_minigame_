import { describe, expect, it } from "vitest";
import { isSessionClaims } from "./session-claims.js";

describe("isSessionClaims", () => {
  it("accepts web platform", () => {
    expect(
      isSessionClaims({
        playerId: "p1-test",
        displayName: "Sky",
        platform: "web",
        exp: 9_999_999_999,
      })
    ).toBe(true);
  });
});