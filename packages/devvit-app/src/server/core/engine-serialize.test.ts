import { describe, expect, it } from "vitest";
import { LOBBY_SIZE, MatchEngine } from "@witch-hunt/shared";
import { engineToStoredBlob, storedBlobToEngine } from "./engine-serialize.js";
import { matchEngineConfig } from "./match-authority.js";

describe("engine serialization", () => {
  it("round-trips after an 8-player deal into intro day", () => {
    const engine = new MatchEngine("post-test", matchEngineConfig);
    for (let i = 0; i < LOBBY_SIZE; i++) {
      const seat = engine.join(`user-${i}`, `Player ${i}`);
      expect(seat).toBe(i);
    }
    expect(engine.state.phase).toBe("day");
    expect(engine.state.introDayActive).toBe(true);

    const blob = engineToStoredBlob(engine);
    const json = JSON.stringify(blob);
    const restored = storedBlobToEngine(JSON.parse(json));

    expect(restored.state.matchId).toBe("post-test");
    expect(restored.state.phase).toBe("day");
    expect(restored.state.introDayActive).toBe(true);
    expect(restored.state.seats.every((s) => s.playerId && s.roleId && s.teenId)).toBe(
      true
    );
    expect(restored.toPublicSeats()).toEqual(engine.toPublicSeats());
  });
});