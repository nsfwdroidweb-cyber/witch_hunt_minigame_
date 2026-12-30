import { describe, expect, it } from "vitest";
import { MatchEngine } from "./engine.js";
import { LOBBY_SIZE } from "../constants.js";
import { nightActionStepId } from "./night-steps.js";

function fillLobby(engine: MatchEngine): void {
  for (let i = 0; i < LOBBY_SIZE; i++) {
    engine.join(`p${i}`, `Player ${i}`);
  }
}

function skipIntroDay(engine: MatchEngine): void {
  engine.endIntroDay();
}

describe("Coven Mother silence", () => {
  it("blocks circle vote on the vote day after dawn naming", () => {
    const engine = new MatchEngine("m-silence", {
      instantTimers: true,
      deckVersion: "v1",
    });
    fillLobby(engine);
    engine.devSetPlayerRole("p0", "matriarch");
    const victim = engine.state.seats.find((s) => s.playerId === "p1")!;
    skipIntroDay(engine);
    const r = engine.state.round;
    expect(
      engine.submitNightAction("p0", nightActionStepId(r, "matriarch"), {
        kind: "target",
        seatIndex: victim.seatIndex,
      })
    ).toBeNull();
    engine.endNight();
    expect(victim.voteSilenced).toBe(true);
    expect(engine.state.cantorLog.some((l) => l.includes("silenced"))).toBe(true);
    expect(engine.submitDayVote(victim.playerId!, victim.seatIndex)).toBe("silenced");
  });
});

describe("Stockade Binder bind", () => {
  it("binds coven targets on first night until next dawn", () => {
    const engine = new MatchEngine("m-bind", {
      instantTimers: true,
      deckVersion: "v1",
    });
    fillLobby(engine);
    engine.devSetPlayerRole("p0", "binder");
    engine.devSetPlayerRole("p1", "witch");
    skipIntroDay(engine);
    expect(engine.state.nightNumber).toBe(1);
    const r = engine.state.round;
    const witch = engine.state.seats.find((s) => s.playerId === "p1")!;
    expect(
      engine.submitNightAction("p0", nightActionStepId(r, "binder"), {
        kind: "target",
        seatIndex: witch.seatIndex,
      })
    ).toBeNull();
    engine.endNight();
    expect(witch.voteBound).toBe(true);
    expect(engine.state.cantorLog.some((l) => l.includes("bound"))).toBe(true);
    expect(engine.submitDayVote(witch.playerId!, 0)).toBe("bound");

    engine.resolveDayVote();
    if (engine.state.hagCastOpen) {
      const hag = engine.state.seats.find((s) => s.roleId === "village_hag");
      expect(hag?.playerId).toBeTruthy();
      engine.submitHagCastOut(hag!.playerId!, null);
    }
    expect(engine.state.nightNumber).toBe(2);
    expect(
      engine.submitNightAction(witch.playerId!, nightActionStepId(engine.state.round, "coven_kill"), {
        kind: "target",
        seatIndex: 0,
      })
    ).toBe("bound");
  });
});