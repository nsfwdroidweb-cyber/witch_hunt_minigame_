import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatchEngine } from "./engine.js";
import { LOBBY_SIZE } from "../constants.js";
import { nightActionStepId } from "./night-steps.js";
import {
  legalCovenKillTargets,
  seatParticipatesInCovenKillVote,
} from "./night.js";

const TIMER_CFG = {
  discussionMs: 30_000,
  voteMs: 45_000,
  hagCastMs: 15_000,
  nightStepMs: 45_000,
  instantTimers: false,
  deckVersion: "v3" as const,
};

function fillLobby(engine: MatchEngine): void {
  for (let i = 0; i < LOBBY_SIZE; i++) {
    engine.join(`p${i}`, `Player ${i}`);
  }
}

function skipIntroDay(engine: MatchEngine): void {
  engine.endIntroDay();
}

function passCovenKillVotes(engine: MatchEngine): void {
  const r = engine.state.round;
  const coven = engine.state.seats.filter(
    (s) => seatParticipatesInCovenKillVote(s) && s.playerId
  );
  const legal = legalCovenKillTargets(engine.state.seats);
  const target = legal[0];
  if (!target && !coven.length) return;
  for (const s of coven) {
    expect(
      engine.submitNightAction(s.playerId!, nightActionStepId(r, "coven_kill"), {
        kind: "target",
        seatIndex: target!,
      })
    ).toBeNull();
  }
}

describe("day/night cycle (engine)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses default hagCastMs (15s) for Village Hag cast-out", () => {
    const engine = new MatchEngine("cycle-hag-ms", { instantTimers: false });
    expect(engine.config.hagCastMs).toBe(15_000);
    fillLobby(engine);
    skipIntroDay(engine);
    engine.endNight();
    engine.resolveDayVote();
    if (!engine.state.hagCastOpen) return;
    expect(engine.state.phaseEndsAtMs).toBe(Date.now() + 15_000);
  });

  it("schedules discussionMs on intro day only", () => {
    const engine = new MatchEngine("cycle-intro", { ...TIMER_CFG });
    const t0 = Date.now();
    fillLobby(engine);
    expect(engine.state.phase).toBe("day");
    expect(engine.state.introDayActive).toBe(true);
    expect(engine.state.dayVoteOpen).toBe(false);
    expect(engine.state.hagCastOpen).toBe(false);
    expect(engine.state.voteDayNumber).toBe(0);
    expect(engine.state.phaseEndsAtMs).toBe(t0 + TIMER_CFG.discussionMs);
  });

  it("intro → night (nightStepMs) → vote day (voteMs) → hag (hagCastMs) → night", () => {
    const engine = new MatchEngine("cycle-full", { ...TIMER_CFG });
    fillLobby(engine);

    skipIntroDay(engine);
    expect(engine.state.phase).toBe("night");
    expect(engine.state.nightNumber).toBe(1);
    expect(engine.state.round).toBe(1);
    expect(engine.state.phaseEndsAtMs).toBe(Date.now() + TIMER_CFG.nightStepMs);

    engine.endNight();
    expect(engine.state.phase).toBe("day");
    expect(engine.state.introDayActive).toBe(false);
    expect(engine.state.dayVoteOpen).toBe(true);
    expect(engine.state.voteDayNumber).toBe(2);
    expect(engine.state.phaseEndsAtMs).toBe(Date.now() + TIMER_CFG.voteMs);

    const hagBefore = engine.state.seats.find((s) => s.roleId === "village_hag");
    expect(hagBefore?.alive).toBe(true);

    engine.resolveDayVote();
    expect(engine.state.dayVoteOpen).toBe(false);
    if (engine.state.hagCastConsumed) {
      expect(engine.state.hagCastOpen).toBe(false);
      expect(engine.state.phase).toBe("night");
    } else {
      expect(engine.state.hagCastOpen).toBe(true);
      expect(engine.state.phase).toBe("day");
      expect(engine.state.phaseEndsAtMs).toBe(Date.now() + TIMER_CFG.hagCastMs);

      engine.state.hagCastTarget = null;
      engine.resolveHagCastOut();
      expect(engine.state.hagCastOpen).toBe(false);
      expect(engine.state.phase).toBe("night");
      expect(engine.state.round).toBe(2);
      expect(engine.state.nightNumber).toBe(2);
      expect(engine.state.phaseEndsAtMs).toBe(Date.now() + TIMER_CFG.nightStepMs);
    }
  });

  it("skips hag subphase when Village Hag is dead or cast-out charge is spent", () => {
    const engine = new MatchEngine("cycle-no-hag", {
      ...TIMER_CFG,
      instantTimers: true,
    });
    fillLobby(engine);
    skipIntroDay(engine);
    engine.endNight();

    const hag = engine.state.seats.find((s) => s.roleId === "village_hag");
    expect(hag).toBeDefined();
    if (hag) hag.alive = false;

    const roundBefore = engine.state.round;
    engine.resolveDayVote();
    expect(engine.state.hagCastOpen).toBe(false);
    expect(engine.state.phase).toBe("night");
    expect(engine.state.round).toBe(roundBefore + 1);
  });

  it("devAdvancePhase walks the same path as timer ticks (intro → night → vote → hag → night)", () => {
    const engine = new MatchEngine("cycle-dev", {
      ...TIMER_CFG,
      instantTimers: true,
      devMechanics: true,
    });
    for (let i = 0; i < LOBBY_SIZE; i++) {
      engine.join(`p${i}`, `P${i}`);
    }
    engine.devStartMatchWithBots();

    const trail: string[] = [];
    const snap = () => {
      const s = engine.state;
      if (s.phase === "day") {
        if (s.introDayActive) trail.push("day:discussion");
        else if (s.dayVoteOpen) trail.push("day:vote");
        else if (s.hagCastOpen) trail.push("day:hag");
        else trail.push("day:idle");
      } else {
        trail.push(s.phase);
      }
    };

    snap();
    engine.devAdvancePhase();
    snap();
    engine.devAdvancePhase();
    snap();
    engine.devAdvancePhase();
    snap();
    engine.devAdvancePhase();
    snap();
    engine.devAdvancePhase();
    snap();

    expect(trail[0]).toBe("day:discussion");
    expect(trail[1]).toBe("night");
    expect(trail[2]).toBe("day:vote");
    expect(trail[3]).toMatch(/^day:(hag|idle)$/);
    if (trail[3] === "day:hag") {
      expect(trail[4]).toBe("night");
    } else {
      expect(trail[3]).toBe("day:idle");
      expect(trail[4]).toBe("night");
    }
  });

  it("endNight calls beginDay in-process (no timed dawn phase)", () => {
    const engine = new MatchEngine("cycle-dawn", { instantTimers: true });
    fillLobby(engine);
    skipIntroDay(engine);
    const phases: string[] = [];
    const origBeginDay = engine.beginDay.bind(engine);
    engine.beginDay = () => {
      phases.push(`beginDay@${engine.state.phase}`);
      origBeginDay();
    };
    engine.endNight();
    expect(phases).toEqual(["beginDay@dawn"]);
    expect(engine.state.phase).toBe("day");
    expect(engine.state.dayVoteOpen).toBe(true);
  });

  it("hag timer expiry is a pass (null target) then night", () => {
    const engine = new MatchEngine("cycle-hag-pass", { ...TIMER_CFG });
    fillLobby(engine);
    skipIntroDay(engine);
    engine.endNight();
    engine.resolveDayVote();
    if (!engine.state.hagCastOpen) return;

    expect(engine.state.hagCastTarget).toBeUndefined();
    engine.state.hagCastTarget = null;
    engine.resolveHagCastOut();
    expect(engine.state.phase).toBe("night");
    expect(engine.state.cantorLog.some((l) => l.includes("no exile"))).toBe(true);
  });
});

describe("day/night cycle (coven kill votes)", () => {
  it("stays on night until endNight even after all coven votes lock (engine has no auto-advance)", () => {
    const engine = new MatchEngine("cycle-coven", { instantTimers: true });
    fillLobby(engine);
    skipIntroDay(engine);
    passCovenKillVotes(engine);
    expect(engine.state.phase).toBe("night");
    engine.endNight();
    expect(engine.state.phase).toBe("day");
    expect(engine.state.dayVoteOpen).toBe(true);
  });
});