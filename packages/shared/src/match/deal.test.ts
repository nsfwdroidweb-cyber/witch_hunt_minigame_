import { describe, expect, it } from "vitest";
import { LOBBY_SIZE } from "../constants.js";
import {
  buildV1RoleDeck,
  buildV2RoleDeck,
  buildV3RoleDeck,
  V2_GOOD_SPECIALTY_POOL,
  V3_BAD_SPECIALTY_POOL,
  shuffle,
  dealRandomizedPlacement,
} from "./deal.js";
import { factionOf } from "../win.js";
import { V1_MINISTER_ROLE_ID } from "../constants.js";
import type { InternalSeat } from "./types.js";

function stagingSeats(): InternalSeat[] {
  return Array.from({ length: LOBBY_SIZE }, (_, seatIndex) => ({
    seatIndex,
    playerId: `p${seatIndex}`,
    displayName: `Player ${seatIndex}`,
    teenId: null,
    roleId: null,
    alive: false,
    ready: false,
    revealedRoleId: null,
    castOutImmune: false,
    voteSilenced: false,
    voteBound: false,
  }));
}

describe("dealRandomizedPlacement", () => {
  it("permutes players onto seats independently of join order", () => {
    const seats = stagingSeats();
    dealRandomizedPlacement(seats, () => 0);
    const playerAtSeat = seats.map((s) => s.playerId);
    expect(new Set(playerAtSeat).size).toBe(8);
    expect(playerAtSeat).not.toEqual(["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7"]);
  });

  it("assigns 8 distinct teens and v1 role counts", () => {
    const seats = stagingSeats();
    dealRandomizedPlacement(seats);
    const teens = new Set(seats.map((s) => s.teenId));
    expect(teens.size).toBe(8);
    const roles = seats.map((s) => s.roleId).sort();
    expect(roles.filter((r) => r === "wayfarer" || r === "doubter").length).toBe(2);
    expect(roles.filter((r) => r === "witch").length).toBe(2);
    expect(roles.filter((r) => r === V1_MINISTER_ROLE_ID).length).toBe(1);
    expect(roles.filter((r) => r === "village_hag").length).toBe(1);
    expect(
      roles.filter(
        (r) =>
          r !== "wayfarer" &&
          r !== "doubter" &&
          r !== "witch" &&
          r !== V1_MINISTER_ROLE_ID &&
          r !== "village_hag"
      ).length
    ).toBe(2);
  });
});

describe("buildV2RoleDeck", () => {
  it("deals 2 witches, village hag, 2 specialties, 2 pilgrims, 1 false witness", () => {
    const roles = buildV2RoleDeck(() => 0.42);
    expect(roles).toHaveLength(8);
    expect(roles.filter((r) => r === "witch").length).toBe(2);
    expect(roles.filter((r) => r === "village_hag").length).toBe(1);
    expect(roles.filter((r) => r === "false_witness").length).toBe(1);
    expect(roles.filter((r) => r === "wayfarer" || r === "doubter").length).toBe(2);
    const specialtyCount = roles.filter(
      (r) =>
        r !== "witch" &&
        r !== "false_witness" &&
        r !== "wayfarer" &&
        r !== "doubter" &&
        r !== "village_hag"
    ).length;
    expect(specialtyCount).toBe(2);
  });
});

describe("buildV3RoleDeck", () => {
  it("with False Witness as +1, deals 2 good specialties and no coven adept", () => {
    let sawWitness = false;
    for (let trial = 0; trial < 400; trial++) {
      const roles = buildV3RoleDeck(() => Math.random());
      if (!roles.includes("false_witness")) continue;
      sawWitness = true;
      expect(roles.filter((r) => V2_GOOD_SPECIALTY_POOL.includes(r))).toHaveLength(2);
      expect(roles.filter((r) => V3_BAD_SPECIALTY_POOL.includes(r))).toHaveLength(0);
      expect(roles.filter((r) => r === "false_witness").length).toBe(1);
      expect(roles.filter((r) => r === "wayfarer" || r === "doubter").length).toBe(1);
      break;
    }
    expect(sawWitness).toBe(true);
  });

  it("deals 2 witches, minister, hag, 1 good + 1 bad specialty, 2 pilgrims", () => {
    const roles = buildV3RoleDeck(() => 0.51);
    expect(roles).toHaveLength(8);
    expect(roles.filter((r) => r === "witch").length).toBe(2);
    expect(roles.filter((r) => r === V1_MINISTER_ROLE_ID).length).toBe(1);
    expect(roles.filter((r) => r === "village_hag").length).toBe(1);
    expect(roles.filter((r) => r === "wayfarer" || r === "doubter").length).toBe(2);
    const extras = roles.filter(
      (r) =>
        r !== "witch" &&
        r !== V1_MINISTER_ROLE_ID &&
        r !== "village_hag" &&
        r !== "wayfarer" &&
        r !== "doubter"
    );
    expect(extras).toHaveLength(2);
    expect(extras.filter((r) => V2_GOOD_SPECIALTY_POOL.includes(r))).toHaveLength(1);
    expect(extras.filter((r) => V3_BAD_SPECIALTY_POOL.includes(r))).toHaveLength(1);
    expect(factionOf(extras.find((r) => V3_BAD_SPECIALTY_POOL.includes(r))!)).toBe(
      "coven"
    );
  });
});

describe("buildV1RoleDeck", () => {
  it("always deals 2 witches, minister, village hag, 2 specialties, 2 citizens", () => {
    const roles = buildV1RoleDeck(() => 0.42);
    expect(roles).toHaveLength(8);
    expect(roles.filter((r) => r === "witch").length).toBe(2);
    expect(roles.filter((r) => r === V1_MINISTER_ROLE_ID).length).toBe(1);
    expect(roles.filter((r) => r === "village_hag").length).toBe(1);
    expect(roles.filter((r) => r === "wayfarer" || r === "doubter").length).toBe(2);
  });
});

describe("shuffle", () => {
  it("changes order with biased rng", () => {
    const out = shuffle([1, 2, 3, 4], () => 0);
    expect(out).not.toEqual([1, 2, 3, 4]);
  });
});