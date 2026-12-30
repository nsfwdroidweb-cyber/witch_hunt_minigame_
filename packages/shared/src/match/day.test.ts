import { describe, expect, it } from "vitest";
import { dayVoteProgress, dayVoteWeight, tallyDayVotes } from "./day.js";
import type { InternalSeat } from "./types.js";

function seat(i: number, roleId: InternalSeat["roleId"]): InternalSeat {
  return {
    seatIndex: i,
    playerId: `p${i}`,
    displayName: `P${i}`,
    teenId: null,
    roleId,
    alive: true,
    ready: true,
    revealedRoleId: null,
    castOutImmune: false,
    voteSilenced: false,
    voteBound: false,
  };
}

describe("dayVoteWeight", () => {
  it("elders count as two", () => {
    expect(dayVoteWeight(seat(0, "elder"))).toBe(2);
    expect(dayVoteWeight(seat(1, "wayfarer"))).toBe(1);
  });

  it("progress uses weights", () => {
    const seats = [seat(0, "elder"), seat(1, "wayfarer"), seat(2, "wayfarer")];
    const locked = new Set([0]);
    expect(dayVoteProgress(seats, locked)).toEqual({ submitted: 2, eligible: 4 });
  });
});

describe("tallyDayVotes weighted", () => {
  it("elder vote counts double", () => {
    const seats = [seat(0, "elder"), seat(1, "wayfarer"), seat(2, "wayfarer")];
    const votes = new Map<number, number | null>();
    votes.set(0, 2);
    votes.set(1, 2);
    votes.set(2, 1);
    const r = tallyDayVotes(seats, votes);
    expect(r.executed).toBe(2);
    expect(r.tally[2]).toBe(3);
  });
});