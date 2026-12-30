import {
  ALL_TEEN_IDS,
  V1_MINISTER_ROLE_ID,
  V1_SPECIALTY_ROLE_POOL,
  V1_VILLAGE_HAG_ROLE_ID,
  type RoleId,
  type TeenId,
} from "../constants.js";
import type { DeckVersion, InternalSeat } from "./types.js";

export function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 8-player composition: 2 witches, 1 Minister, 1 Village Hag, 2 random specialties, 2 Wayfarers/Doubters.
 */
export function buildV1RoleDeck(rng: () => number = Math.random): RoleId[] {
  const specialties = shuffle([...V1_SPECIALTY_ROLE_POOL], rng).slice(0, 2);
  const citizens = shuffle<RoleId>(["wayfarer", "wayfarer"], rng);
  const roles: RoleId[] = [
    "witch",
    "witch",
    V1_MINISTER_ROLE_ID,
    V1_VILLAGE_HAG_ROLE_ID,
    ...specialties,
    ...citizens,
  ];
  if (roles.length !== 8) {
    throw new Error(`buildV1RoleDeck: expected 8 roles, got ${roles.length}`);
  }
  return shuffle(roles, rng);
}

/** Phase B — 2 witch, 2 good specialty, 2 pilgrim filler; False Witness fills the +1 coven specialty seat. */
export const V2_GOOD_SPECIALTY_POOL: readonly RoleId[] = [
  "herbalist",
  "seer",
  "elder",
  "confessor",
  "witchfinder",
  "binder",
] as const;

/** Coven adept drawn as the single "bad specialty" in deck v3 (base witches are separate). */
export const V3_BAD_SPECIALTY_POOL: readonly RoleId[] = [
  "matriarch",
  "mad_prophet",
] as const;

/** Phase B — False Witness in the coven +1 slot (no Minister); 2× good specialty when masquerade deals. */
export function buildV2RoleDeck(rng: () => number = Math.random): RoleId[] {
  const specialties = shuffle([...V2_GOOD_SPECIALTY_POOL], rng).slice(0, 2);
  const pilgrims = shuffle<RoleId>(["wayfarer", "doubter"], rng);
  const roles: RoleId[] = [
    "witch",
    "witch",
    V1_VILLAGE_HAG_ROLE_ID,
    ...specialties,
    ...pilgrims,
    "false_witness",
  ];
  if (roles.length !== 8) {
    throw new Error(`buildV2RoleDeck: expected 8 roles, got ${roles.length}`);
  }
  return shuffle(roles, rng);
}

/** Bad specialty slot — coven adept or False Witness masquerade (+2 good specialty when witness deals). */
export const V3_COVEN_PLUS_ONE_POOL: readonly RoleId[] = [
  ...V3_BAD_SPECIALTY_POOL,
  "false_witness",
] as const;

/**
 * Canonical 8p deck — 2 witches, Minister, Village Hag, 1–2 good specialties, 1 coven +1, 2 pilgrims.
 */
export function buildV3RoleDeck(rng: () => number = Math.random): RoleId[] {
  const pilgrims = shuffle<RoleId>(["wayfarer", "wayfarer", "doubter"], rng).slice(0, 2);
  const plusOne = shuffle([...V3_COVEN_PLUS_ONE_POOL], rng)[0]!;
  let roles: RoleId[];
  if (plusOne === "false_witness") {
    const goodSpecialties = shuffle([...V2_GOOD_SPECIALTY_POOL], rng).slice(0, 2);
    const pilgrimFiller = shuffle<RoleId>(["wayfarer", "doubter"], rng)[0]!;
    roles = [
      "witch",
      "witch",
      V1_MINISTER_ROLE_ID,
      V1_VILLAGE_HAG_ROLE_ID,
      ...goodSpecialties,
      pilgrimFiller,
      "false_witness",
    ];
  } else {
    const goodSpecialty = shuffle([...V2_GOOD_SPECIALTY_POOL], rng)[0]!;
    roles = [
      "witch",
      "witch",
      V1_MINISTER_ROLE_ID,
      V1_VILLAGE_HAG_ROLE_ID,
      goodSpecialty,
      plusOne,
      ...pilgrims,
    ];
  }
  if (roles.length !== 8) {
    throw new Error(`buildV3RoleDeck: expected 8 roles, got ${roles.length}`);
  }
  return shuffle(roles, rng);
}

export function buildRoleDeckForVersion(
  version: DeckVersion,
  rng: () => number = Math.random
): RoleId[] {
  if (version === "v2") return buildV2RoleDeck(rng);
  if (version === "v3") return buildV3RoleDeck(rng);
  return buildV1RoleDeck(rng);
}

/**
 * At Deal: three independent server shuffles — players onto pillows (seat indices),
 * roles onto seats, teens onto seats. Join order does not determine pillow, teen, or role.
 */
export function dealRandomizedPlacement(
  seats: InternalSeat[],
  rng: () => number = Math.random,
  deckVersion: DeckVersion = "v1"
): void {
  const entrants = seats
    .filter((s) => s.playerId !== null)
    .map((s) => ({
      playerId: s.playerId!,
      displayName: s.displayName,
    }));
  if (entrants.length !== seats.length) {
    throw new Error(
      `dealRandomizedPlacement: need ${seats.length} players, got ${entrants.length}`
    );
  }

  const playersOnSeats = shuffle(entrants, rng);
  const roles = buildRoleDeckForVersion(deckVersion, rng);
  const teens = shuffle([...ALL_TEEN_IDS], rng).slice(0, seats.length) as TeenId[];

  for (let i = 0; i < seats.length; i++) {
    seats[i].playerId = playersOnSeats[i].playerId;
    seats[i].displayName = playersOnSeats[i].displayName;
    seats[i].roleId = roles[i];
    seats[i].teenId = teens[i];
    seats[i].alive = true;
    seats[i].ready = true;
    seats[i].revealedRoleId = null;
    seats[i].castOutImmune = false;
    seats[i].voteSilenced = false;
    seats[i].voteBound = false;
  }
}

/** @deprecated use dealRandomizedPlacement */
export function dealRolesAndTeens(
  seats: InternalSeat[],
  rng: () => number = Math.random
): void {
  dealRandomizedPlacement(seats, rng);
}

export function rolesInDeck(seats: InternalSeat[]): Set<RoleId> {
  const s = new Set<RoleId>();
  for (const seat of seats) {
    if (seat.roleId) s.add(seat.roleId);
  }
  return s;
}