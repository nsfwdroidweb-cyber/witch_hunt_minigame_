import { describe, expect, it } from "vitest";
import type { JoinClaims } from "@witch-hunt/shared";
import { signJoinToken, verifyJoinToken } from "./join-token.js";

const secret = "test-secret";

describe("join token", () => {
  it("round-trips valid claims", () => {
    const claims: JoinClaims = {
      playerId: "p1",
      lobbyId: "lobby-a",
      seatIndex: 3,
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const token = signJoinToken(claims, secret);
    const result = verifyJoinToken(token, secret);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.claims).toEqual(claims);
  });

  it("rejects bad signature", () => {
    const claims: JoinClaims = {
      playerId: "p1",
      lobbyId: "lobby-a",
      seatIndex: 0,
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const token = signJoinToken(claims, secret);
    const result = verifyJoinToken(token, "wrong-secret");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("bad_sig");
  });

  it("rejects expired token", () => {
    const claims: JoinClaims = {
      playerId: "p1",
      lobbyId: "lobby-a",
      seatIndex: 0,
      exp: 1,
    };
    const token = signJoinToken(claims, secret);
    const result = verifyJoinToken(token, secret);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("expired");
  });
});