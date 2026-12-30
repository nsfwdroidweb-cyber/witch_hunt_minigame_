import { describe, expect, it } from "vitest";
import {
  emptyNightActions,
  resolveCovenKillTarget,
  resolveNight,
} from "./night.js";
import type { InternalSeat } from "./types.js";

function mockSeats(): InternalSeat[] {
  return Array.from({ length: 8 }, (_, seatIndex) => ({
    seatIndex,
    playerId: `p${seatIndex}`,
    displayName: `P${seatIndex}`,
    teenId: null,
    roleId:
      seatIndex === 6
        ? "seer"
        : seatIndex === 5
          ? "herbalist"
          : seatIndex < 4
            ? "wayfarer"
            : "witch",
    alive: true,
    ready: true,
    revealedRoleId: null,
    castOutImmune: false,
    voteSilenced: false,
    voteBound: false,
  }));
}

describe("resolveCovenKillTarget", () => {
  it("allows one kill when both witches agree", () => {
    const seats = mockSeats();
    const votes = new Map<number, number | null>();
    votes.set(4, 0);
    votes.set(7, 0);
    expect(resolveCovenKillTarget(seats, votes)).toBe(0);
  });

  it("ignores Mad Prophet and False Witness votes", () => {
    const seats = mockSeats();
    seats[2] = { ...seats[2]!, roleId: "mad_prophet" };
    const votes = new Map<number, number | null>();
    votes.set(2, 0);
    votes.set(4, 1);
    votes.set(7, 1);
    expect(resolveCovenKillTarget(seats, votes)).toBe(1);
  });

  it("ignores masquerade votes; majority is among kill voters only", () => {
    const seats = mockSeats();
    seats[3] = { ...seats[3]!, roleId: "false_witness" };
    const votes = new Map<number, number | null>();
    votes.set(3, 0);
    votes.set(4, 1);
    votes.set(7, 1);
    expect(resolveCovenKillTarget(seats, votes)).toBe(1);
  });

  it("requires majority among coven", () => {
    const seats = mockSeats();
    const votes = new Map<number, number | null>();
    votes.set(4, 0);
    votes.set(7, 1);
    expect(resolveCovenKillTarget(seats, votes)).toBeNull();
    votes.set(7, 0);
    expect(resolveCovenKillTarget(seats, votes)).toBe(0);
  });
});

describe("resolveNight", () => {
  it("mad prophet solo kill respects herbalist salve on the same target", () => {
    const seats = mockSeats();
    seats[3] = { ...seats[3]!, roleId: "mad_prophet" };
    const actions = emptyNightActions();
    actions.herbalistTarget = 4;
    actions.covenVotes.set(4, 4);
    actions.covenVotes.set(7, 4);
    actions.madProphetTarget = 4;
    const res = resolveNight(seats, actions, true);
    expect(res.ritualFailed).toBe(true);
    expect(res.killedSeatIndices).toHaveLength(0);
    expect(res.herbalistSalveUnusedOnTarget).toBeNull();
  });

  it("mad prophet and coven can each kill when salve is on a third seat", () => {
    const seats = mockSeats();
    seats[3] = { ...seats[3]!, roleId: "mad_prophet" };
    const actions = emptyNightActions();
    actions.herbalistTarget = 0;
    actions.covenVotes.set(4, 1);
    actions.covenVotes.set(7, 1);
    actions.madProphetTarget = 4;
    const res = resolveNight(seats, actions, true);
    expect(res.ritualFailed).toBe(false);
    expect(res.killedSeatIndices.sort()).toEqual([1, 4]);
    expect(res.herbalistSalveUnusedOnTarget).toBe(0);
  });

  it("marks salve wasted when coven did not aim at salved seat", () => {
    const seats = mockSeats();
    const actions = emptyNightActions();
    actions.herbalistTarget = 2;
    actions.covenVotes.set(4, 0);
    actions.covenVotes.set(7, 0);
    const res = resolveNight(seats, actions, true);
    expect(res.killedSeatIndices).toEqual([0]);
    expect(res.herbalistSalveUnusedOnTarget).toBe(2);
  });

  it("does not mark salve wasted when salve blocked coven target", () => {
    const seats = mockSeats();
    const actions = emptyNightActions();
    actions.herbalistTarget = 0;
    actions.covenVotes.set(4, 0);
    actions.covenVotes.set(7, 0);
    const res = resolveNight(seats, actions, true);
    expect(res.killedSeatIndices).toHaveLength(0);
    expect(res.herbalistSalveUnusedOnTarget).toBeNull();
  });

  it("blocks coven kill on protected target", () => {
    const seats = mockSeats();
    const actions = emptyNightActions();
    actions.herbalistTarget = 0;
    actions.covenVotes.set(4, 0);
    actions.covenVotes.set(7, 0);
    const res = resolveNight(seats, actions, true);
    expect(res.killedSeatIndices).toHaveLength(0);
    expect(res.ritualFailed).toBe(true);
  });
});