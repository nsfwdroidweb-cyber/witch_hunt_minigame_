import { describe, expect, it } from "vitest";
import { LOBBY_SIZE, MatchEngine } from "@witch-hunt/shared";
import { matchEngineConfig } from "./match-authority.js";

describe("lobby profile rename (engine)", () => {
  it("updates seated name only in lobby phase", () => {
    const engine = new MatchEngine("post", matchEngineConfig);
    engine.join("u1", "Before");
    expect(engine.setDisplayName("u1", "After")).toBe(true);
    expect(engine.seatByPlayer("u1")!.displayName).toBe("After");
  });

  it("rejects rename after deal", () => {
    const engine = new MatchEngine("post", { ...matchEngineConfig, instantTimers: true });
    for (let i = 0; i < LOBBY_SIZE; i++) {
      engine.join(`u${i}`, `N${i}`);
    }
    if (engine.state.phase === "lobby") {
      engine.forceDeal(() => 0.37);
    }
    expect(engine.state.phase).not.toBe("lobby");
    expect(engine.setDisplayName("u0", "Late")).toBe(false);
  });
});