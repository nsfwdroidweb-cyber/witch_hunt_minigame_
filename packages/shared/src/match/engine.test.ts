import { describe, expect, it } from "vitest";
import { MatchEngine } from "./engine.js";
import { LOBBY_SIZE } from "../constants.js";
import { nightActionStepId } from "./night-steps.js";
import {
  legalCovenKillTargets,
  seatParticipatesInCovenKillVote,
} from "./night.js";

function fillLobby(engine: MatchEngine, rng?: () => number): void {
  for (let i = 0; i < LOBBY_SIZE; i++) {
    const seat = engine.join(`p${i}`, `Player ${i}`);
    expect(seat).not.toBeNull();
    if (i < LOBBY_SIZE - 1) {
      expect(seat).toBe(i);
      expect(engine.state.phase).toBe("lobby");
    }
  }
  if (engine.state.phase === "lobby") {
    engine.forceDeal(rng);
  }
  expect(engine.state.phase).toBe("day");
  expect(engine.state.dayVoteOpen).toBe(false);
}

/** Intro day (discussion) → night */
function skipIntroDay(engine: MatchEngine): void {
  expect(engine.state.phase).toBe("day");
  expect(engine.state.dayVoteOpen).toBe(false);
  engine.endIntroDay();
  expect(engine.state.phase).toBe("night");
}

/** Submit coven votes (all living coven) and end the unified night window. */
function finishNight(engine: MatchEngine): void {
  if (engine.state.phase !== "night") return;
  const r = engine.state.round;
  const coven = engine.state.seats.filter(
    (s) => seatParticipatesInCovenKillVote(s) && s.playerId
  );
  if (coven.length) {
    const legal = legalCovenKillTargets(engine.state.seats);
    const target = legal[0] ?? null;
    for (const s of coven) {
      if (target !== null) {
        expect(
          engine.submitNightAction(s.playerId!, nightActionStepId(r, "coven_kill"), {
            kind: "target",
            seatIndex: target,
          })
        ).toBeNull();
      }
    }
  }
  for (const seat of engine.state.seats) {
    if (!seat.playerId || !seat.alive || !seat.roleId) continue;
    const panel = engine.abilityPanelStateForSeat(seat.seatIndex);
    if (!panel.ability.available || !panel.ability.submit) continue;
    if (panel.ability.submit.kind !== "night_action") continue;
    if (panel.ability.submit.stepId.includes("coven_kill")) continue;
    engine.submitNightAction(seat.playerId, panel.ability.submit.stepId, { kind: "pass" });
  }
  engine.endNight();
}

/** Deterministic RNG for tests */
function seqRand(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length] ?? 0.5;
}

describe("MatchEngine lifecycle", () => {
  it("deals into intro day (not night)", () => {
    const engine = new MatchEngine("m1", {
      instantTimers: true,
      deckVersion: "v1",
    });
    fillLobby(engine, seqRand([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]));
    expect(engine.state.phase).toBe("day");
    expect(engine.state.dayVoteOpen).toBe(false);
    expect(engine.state.round).toBe(1);
    const teens = new Set(engine.state.seats.map((s) => s.teenId));
    expect(teens.size).toBe(8);
    const roles = engine.state.seats.map((s) => s.roleId).sort();
    expect(roles.filter((r) => r === "village_hag").length).toBe(1);
    expect(roles.filter((r) => r === "wayfarer" || r === "doubter").length).toBe(2);
    expect(roles.filter((r) => r === "witch").length).toBe(2);
    expect(roles.filter((r) => r === "constable").length).toBe(1);
    const specialties = roles.filter(
      (r) =>
        r !== "wayfarer" &&
        r !== "doubter" &&
        r !== "witch" &&
        r !== "constable" &&
        r !== "village_hag"
    );
    expect(specialties.length).toBe(2);
  });

  it("intro discussion timer ends into night", () => {
    const engine = new MatchEngine("m-intro", { instantTimers: true });
    fillLobby(engine);
    engine.endIntroDay();
    expect(engine.state.phase).toBe("night");
    expect(engine.state.round).toBe(1);
  });

  it("first night resolves to vote day with vote open", () => {
    const engine = new MatchEngine("m-vote-day", { instantTimers: true });
    fillLobby(engine);
    skipIntroDay(engine);
    finishNight(engine);
    expect(engine.state.phase).toBe("day");
    expect(engine.state.dayVoteOpen).toBe(true);
  });
});

describe("False Witness masquerade", () => {
  it("cannot submit a coven kill vote", () => {
    const engine = new MatchEngine("m-fc", { instantTimers: true });
    fillLobby(engine);
    engine.devSetPlayerRole("p0", "false_witness");
    skipIntroDay(engine);
    const legal = legalCovenKillTargets(engine.state.seats);
    expect(legal.length).toBeGreaterThan(0);
    const err = engine.submitNightAction(
      "p0",
      nightActionStepId(engine.state.round, "coven_kill"),
      { kind: "target", seatIndex: legal[0]! }
    );
    expect(err).toBe("not_eligible");
  });
});

describe("Day circle vote", () => {
  it("weighted majority burns the top suspect", () => {
    const engine = new MatchEngine("m-burn", { instantTimers: true });
    fillLobby(engine);
    skipIntroDay(engine);
    finishNight(engine);
    expect(engine.state.dayVoteOpen).toBe(true);
    const aliveVotable = engine.state.seats.filter(
      (s) => s.alive && !s.castOutImmune
    );
    const burnTarget = aliveVotable[0]!.seatIndex;
    const altTarget = aliveVotable.find((s) => s.seatIndex !== burnTarget)!.seatIndex;
    for (const seat of engine.state.seats) {
      if (!seat.alive || seat.castOutImmune || !seat.playerId) continue;
      const target = seat.seatIndex === burnTarget ? altTarget : burnTarget;
      expect(engine.submitDayVote(seat.playerId, target)).toBeNull();
    }
    const victim = engine.state.seats[burnTarget];
    expect(victim?.alive).toBe(true);
    engine.resolveDayVote();
    expect(victim?.alive).toBe(false);
    expect(victim?.revealedRoleId).toBe(victim?.roleId);
    expect(engine.state.dayVoteOpen).toBe(false);
  });
});

describe("Night resolution", () => {
  it("night 1 allows coven kill after intro day", () => {
    const engine = new MatchEngine("m2", { instantTimers: true });
    fillLobby(engine);
    skipIntroDay(engine);
    expect(engine.state.nightNumber).toBe(1);
    const before = engine.state.seats.filter((s) => s.alive).length;
    finishNight(engine);
    expect(engine.state.phase).toBe("day");
    expect(engine.state.dayVoteOpen).toBe(true);
    const after = engine.state.seats.filter((s) => s.alive).length;
    expect(after).toBeLessThanOrEqual(before);
  });
});

describe("role deal journal", () => {
  it("briefs every role on deal", () => {
    const engine = new MatchEngine("m-journal", { instantTimers: true });
    fillLobby(engine);
    for (const seat of engine.state.seats) {
      if (!seat.roleId) continue;
      const journal = engine.playerJournalForSeat(seat.seatIndex);
      expect(journal[0]).toMatch(/^Your role is the /);
      expect(journal[1]?.length).toBeGreaterThan(10);
    }
  });
});

describe("Confessor", () => {
  it("gives hint to confessor and face reveal to target", () => {
    const engine = new MatchEngine("m-confessor", { instantTimers: true });
    for (let i = 0; i < LOBBY_SIZE; i++) {
      engine.join(`p${i}`, `Player ${i}`);
    }
    let confessorSeat = engine.state.seats[0]!;
    let witchSeat = engine.state.seats[1]!;
    engine.state.seats.forEach((s, i) => {
      s.roleId = i === 0 ? "confessor" : i === 1 ? "witch" : "wayfarer";
      s.alive = true;
      s.teenId = "T01";
    });
    confessorSeat = engine.state.seats[0]!;
    witchSeat = engine.state.seats[1]!;
    engine.state.round = 1;
    engine.beginNight();
    engine.submitNightAction(
      confessorSeat.playerId!,
      nightActionStepId(1, "confessor"),
      { kind: "target", seatIndex: witchSeat.seatIndex }
    );
    engine.endNight();
    expect(
      engine.state.pendingConfessorResults.get(confessorSeat.seatIndex)?.hint
    ).toBeTruthy();
    expect(
      engine.state.pendingConfessorReveals.get(witchSeat.seatIndex)?.teenId
    ).toBe("T01");
    const targetJournal = engine.playerJournalForSeat(witchSeat.seatIndex);
    expect(targetJournal.some((l) => l.includes("leaned close"))).toBe(true);
  });
});

describe("Herbalist salve", () => {
  it("can shield once per match; pass does not consume", () => {
    const engine = new MatchEngine("m-herb", { instantTimers: true });
    fillLobby(engine);
    engine.state.seats.forEach((s, i) => {
      s.roleId = i === 0 ? "herbalist" : "wayfarer";
      s.alive = true;
      s.teenId = "T01";
    });
    const herb = engine.state.seats[0]!;
    const target = engine.state.seats[1]!;

    engine.state.round = 1;
    engine.beginNight();
    expect(engine.state.nightNumber).toBe(1);
    expect(
      engine.submitNightAction(herb.playerId!, nightActionStepId(1, "herbalist"), {
        kind: "pass",
      })
    ).toBeNull();
    expect(engine.state.herbalistSalveUsed).toBe(false);
    engine.endNight();

    engine.state.round = 2;
    engine.beginNight();
    expect(
      engine.submitNightAction(herb.playerId!, nightActionStepId(2, "herbalist"), {
        kind: "target",
        seatIndex: target.seatIndex,
      })
    ).toBe("wrong_phase");

    const engine2 = new MatchEngine("m-herb-2", { instantTimers: true });
    fillLobby(engine2);
    engine2.state.seats.forEach((s, i) => {
      s.roleId = i === 0 ? "herbalist" : "wayfarer";
      s.alive = true;
      s.teenId = "T01";
    });
    const herb2 = engine2.state.seats[0]!;
    const target2 = engine2.state.seats[1]!;
    engine2.state.round = 1;
    engine2.beginNight();
    expect(
      engine2.submitNightAction(herb2.playerId!, nightActionStepId(1, "herbalist"), {
        kind: "target",
        seatIndex: target2.seatIndex,
      })
    ).toBeNull();
    expect(engine2.state.herbalistSalveUsed).toBe(true);
    engine2.endNight();
    engine2.state.round = 2;
    engine2.beginNight();
    expect(
      engine2.submitNightAction(herb2.playerId!, nightActionStepId(2, "herbalist"), {
        kind: "target",
        seatIndex: target2.seatIndex,
      })
    ).toBe("wrong_phase");
  });
});

describe("Dev mechanics", () => {
  it("devSetPlayerRole replaces journal with Your role is line", () => {
    const engine = new MatchEngine("m-dev-role", {
      instantTimers: true,
      devMechanics: true,
      skipAutoDealOnFull: true,
    });
    for (let i = 0; i < LOBBY_SIZE; i++) {
      engine.join(i === 0 ? "sky" : `bot-${i}`, `P${i}`);
    }
    engine.devStartMatchWithBots();
    const skySeat = engine.state.seats.find((s) => s.playerId === "sky");
    expect(skySeat).toBeDefined();
    engine.devSetPlayerRole("sky", "constable");
    const journal = engine.playerJournalForSeat(skySeat!.seatIndex)!;
    expect(journal[0]).toContain("Your role is the Minister");
    expect(skySeat!.roleId).toBe("constable");
  });

  it("devEliminateSeat clears alive for canvas death test", () => {
    const engine = new MatchEngine("m-dev-kill", {
      instantTimers: true,
      devMechanics: true,
      skipAutoDealOnFull: true,
    });
    for (let i = 0; i < LOBBY_SIZE; i++) {
      engine.join(i === 0 ? "sky" : `bot-${i}`, `P${i}`);
    }
    engine.devStartMatchWithBots();
    const skySeat = engine.state.seats.find((s) => s.playerId === "sky")!;
    expect(engine.devEliminateSeat("sky")).toBeNull();
    expect(skySeat.alive).toBe(false);
  });
});

describe("Day vote", () => {
  it("rejects vote during intro day", () => {
    const engine = new MatchEngine("m-intro-vote", { instantTimers: true });
    fillLobby(engine);
    const voter = engine.state.seats.find((s) => s.playerId)!.playerId!;
    expect(engine.submitDayVote(voter, 1)).toBe("wrong_phase");
  });
});

describe("Win check", () => {
  it("coven wins at parity", () => {
    const engine = new MatchEngine("m4", { instantTimers: true });
    fillLobby(engine);
    const witches = engine.state.seats.filter((s) => s.roleId === "witch");
    const pilgrims = engine.state.seats.filter((s) => s.roleId !== "witch");
    for (const p of pilgrims) {
      p.alive = false;
    }
    for (let i = 2; i < witches.length; i++) {
      witches[i].alive = false;
    }
    const win = engine["checkWinInternal"]();
    expect(win?.winner).toBe("coven");
  });
});