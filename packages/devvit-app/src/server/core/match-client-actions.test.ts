import { describe, expect, it } from "vitest";
import {
  MatchEngine,
  LOBBY_SIZE,
  legalCovenKillTargets,
  nightActionStepId,
  seatParticipatesInCovenKillVote,
} from "@witch-hunt/shared";
import { applyClientMessageOnEngine } from "./match-client-actions.js";

/** Fixed RNG so CI and local runs see the same deal / night outcomes. */
const TEST_RNG = () => 0.37;

function fillLobby(engine: MatchEngine): string[] {
  const ids: string[] = [];
  for (let i = 0; i < LOBBY_SIZE; i++) {
    const id = `p${i}`;
    const seat = engine.join(id, `Name${i}`);
    expect(seat).not.toBeNull();
    ids.push(id);
  }
  if (engine.state.phase === "lobby") engine.forceDeal(TEST_RNG);
  return ids;
}

function skipIntroDay(engine: MatchEngine): void {
  expect(engine.state.phase).toBe("day");
  engine.endIntroDay();
  expect(engine.state.phase).toBe("night");
}

function finishNight(engine: MatchEngine): void {
  const r = engine.state.round;
  const coven = engine.state.seats.filter(
    (s) => seatParticipatesInCovenKillVote(s) && s.playerId
  );
  const legal = legalCovenKillTargets(engine.state.seats);
  const target = legal[0] ?? null;
  for (const s of coven) {
    if (target !== null && s.playerId) {
      engine.submitNightAction(s.playerId, nightActionStepId(r, "coven_kill"), {
        kind: "target",
        seatIndex: target,
      });
    }
  }
  engine.endNight();
}

describe("applyClientMessageOnEngine", () => {
  it("rejects join over action API", () => {
    const engine = new MatchEngine("t", { instantTimers: true });
    const r = applyClientMessageOnEngine(engine, "p0", {
      type: "join",
      matchId: "t",
      playerToken: "",
      displayName: "A",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("invalid_route");
  });

  it("accepts day_vote in vote phase when legal", () => {
    const engine = new MatchEngine("t", { instantTimers: true });
    const ids = fillLobby(engine);
    skipIntroDay(engine);
    finishNight(engine);
    expect(engine.state.dayVoteOpen).toBe(true);

    const voterId = ids.find((id) => {
      const seat = engine.seatByPlayer(id);
      return (
        seat &&
        seat.alive &&
        !seat.voteSilenced &&
        !seat.voteBound &&
        engine.state.phase === "day" &&
        engine.state.dayVoteOpen
      );
    });
    expect(voterId).toBeDefined();
    const voterSeat = engine.seatByPlayer(voterId!)!;
    const targetSeat = engine.state.seats.find(
      (s) => s.alive && s.seatIndex !== voterSeat.seatIndex
    );
    expect(targetSeat).toBeDefined();

    const r = applyClientMessageOnEngine(engine, voterId!, {
      type: "day_vote",
      targetSeatIndex: targetSeat!.seatIndex,
    });
    expect(r.ok).toBe(true);
  });
});