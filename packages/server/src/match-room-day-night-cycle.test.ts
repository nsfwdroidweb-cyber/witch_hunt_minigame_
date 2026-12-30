import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  LOBBY_SIZE,
  dayVoteProgress,
  legalCovenKillTargets,
  nightActionStepId,
  seatParticipatesInCovenKillVote,
} from "@witch-hunt/shared";
import { MatchRoom, type MatchRoomAuth } from "./match-room.js";

const auth: MatchRoomAuth = {
  joinSecret: "test-secret",
  allowLegacyQueryJoin: true,
};

function mockWs() {
  return {
    readyState: 1,
    send: () => {},
    close: () => {},
  } as unknown as import("ws").default;
}

describe("MatchRoom day/night timers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("advances intro day → night → vote when phase timers elapse", () => {
    const room = new MatchRoom("cycle-timers", auth);
    try {
      for (let i = 0; i < LOBBY_SIZE; i++) {
        room.engine.join(`p${i}`, `P${i}`);
      }
      expect(room.engine.state.introDayActive).toBe(true);
      const introEnd = room.engine.state.phaseEndsAtMs!;
      expect(introEnd - Date.now()).toBe(30_000);

      vi.advanceTimersByTime(31_000);
      expect(room.engine.state.phase).toBe("night");
      expect(room.engine.state.nightNumber).toBe(1);

      vi.advanceTimersByTime(46_000);
      expect(room.engine.state.phase).toBe("day");
      expect(room.engine.state.dayVoteOpen).toBe(true);
      expect(room.engine.state.voteDayNumber).toBe(2);
    } finally {
      room.dispose();
    }
  });

  it("ends night early when every coven kill voter has submitted", () => {
    const room = new MatchRoom("cycle-coven-early", auth);
    try {
      for (let i = 0; i < LOBBY_SIZE; i++) {
        room.engine.join(`p${i}`, `P${i}`);
      }
      room.engine.endIntroDay();
      const r = room.engine.state.round;
      const coven = room.engine.state.seats.filter(
        (s) => seatParticipatesInCovenKillVote(s) && s.playerId
      );
      const legal = legalCovenKillTargets(room.engine.state.seats);
      for (const s of coven) {
        room.addConnection(s.playerId!, mockWs());
        room.handleMessage(
          s.playerId!,
          JSON.stringify({
            type: "night_action",
            stepId: nightActionStepId(r, "coven_kill"),
            action: { kind: "target", seatIndex: legal[0]! },
          })
        );
      }
      expect(room.engine.state.phase).toBe("day");
      expect(room.engine.state.dayVoteOpen).toBe(true);
    } finally {
      room.dispose();
    }
  });

  it("snapshots subphase timers aligned with engine flags", () => {
    const room = new MatchRoom("cycle-snapshot", auth);
    const ws = mockWs();
    try {
      for (let i = 0; i < LOBBY_SIZE; i++) {
        room.engine.join(`p${i}`, `P${i}`);
      }
      room.addConnection("p0", ws);
      room.engine.endIntroDay();
      const pub = room["buildPublic"]();
      expect(pub.day.subphase).toBeNull();
      expect(pub.phase).toBe("night");
      expect(pub.night.stepEndsAtMs).not.toBeNull();

      room.engine.endNight();
      const pubVote = room["buildPublic"]();
      expect(pubVote.day.subphase).toBe("vote");
      expect(pubVote.day.voteEndsAtMs).not.toBeNull();
      expect(pubVote.day.discussionEndsAtMs).toBeNull();
      expect(pubVote.day.hagCastEndsAtMs).toBeNull();
    } finally {
      room.dispose();
    }
  });

  it("auto-resolves day vote when every eligible voter locks in", () => {
    const room = new MatchRoom("cycle-vote-early", auth);
    try {
      for (let i = 0; i < LOBBY_SIZE; i++) {
        room.engine.join(`p${i}`, `P${i}`);
      }
      room.engine.endIntroDay();
      room.engine.endNight();
      expect(room.engine.state.dayVoteOpen).toBe(true);

      const { eligible } = dayVoteProgress(
        room.engine.state.seats,
        room.engine.state.dayVoteLocked
      );
      let submitted = 0;
      for (const seat of room.engine.state.seats) {
        if (!seat.alive || seat.castOutImmune || !seat.playerId) continue;
        if (seat.voteSilenced || seat.voteBound) continue;
        room.addConnection(seat.playerId, mockWs());
        room.handleMessage(
          seat.playerId,
          JSON.stringify({
            type: "day_vote",
            targetSeatIndex: seat.seatIndex === 0 ? 1 : 0,
          })
        );
        submitted++;
        if (submitted >= eligible) break;
      }
      expect(room.engine.state.dayVoteOpen).toBe(false);
    } finally {
      room.dispose();
    }
  });

  it("hag cast timer expiry passes cast-out and begins night", () => {
    const room = new MatchRoom("cycle-hag-timer", auth);
    try {
      for (let i = 0; i < LOBBY_SIZE; i++) {
        room.engine.join(`p${i}`, `P${i}`);
      }
      room.engine.endIntroDay();
      room.engine.endNight();
      room.engine.resolveDayVote();
      if (!room.engine.state.hagCastOpen) return;

      vi.advanceTimersByTime(16_000);
      expect(room.engine.state.hagCastOpen).toBe(false);
      expect(room.engine.state.phase).toBe("night");
    } finally {
      room.dispose();
    }
  });
});