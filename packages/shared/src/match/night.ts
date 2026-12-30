import { isCovenMasqueradeRole, type RoleId } from "../constants.js";
import { factionOf } from "../win.js";
import type { InternalSeat } from "./types.js";
import type { NightResolution } from "./types.js";

export type NightActionRecord = {
  herbalistTarget: number | null;
  herbalistPassed: boolean;
  seerTarget: number | null;
  seerPassed: boolean;
  confessorTarget: number | null;
  confessorPassed: boolean;
  madProphetTarget: number | null;
  madProphetPassed: boolean;
  matriarchTarget: number | null;
  matriarchPassed: boolean;
  binderTarget: number | null;
  binderPassed: boolean;
  ministerTarget: number | null;
  /** seat index -> vote target for coven members */
  covenVotes: Map<number, number | null>;
};

export function emptyNightActions(): NightActionRecord {
  return {
    herbalistTarget: null,
    herbalistPassed: false,
    seerTarget: null,
    seerPassed: false,
    confessorTarget: null,
    confessorPassed: false,
    madProphetTarget: null,
    madProphetPassed: false,
    matriarchTarget: null,
    matriarchPassed: false,
    binderTarget: null,
    binderPassed: false,
    ministerTarget: null,
    covenVotes: new Map(),
  };
}

export function legalCovenKillTargets(seats: InternalSeat[]): number[] {
  return seats
    .filter(
      (s) =>
        s.alive &&
        !s.castOutImmune &&
        s.roleId &&
        factionOf(s.roleId) !== "coven",
    )
    .map((s) => s.seatIndex);
}

export function seatIsLivingCoven(seat: InternalSeat): boolean {
  return Boolean(seat.alive && seat.roleId && factionOf(seat.roleId) === "coven");
}

/** Coven kill tally — False Witness masquerade listens only; not counted toward majority. */
export function seatParticipatesInCovenKillVote(seat: InternalSeat): boolean {
  if (!seatIsLivingCoven(seat) || !seat.roleId) return false;
  return !isCovenMasqueradeRole(seat.roleId) && seat.roleId !== "mad_prophet";
}

/** Mad Prophet — solo kill; any living seat except self (witch or pilgrim). */
export function legalMadProphetTargets(
  seats: InternalSeat[],
  actorSeatIndex: number
): number[] {
  return seats
    .filter(
      (s) => s.alive && !s.castOutImmune && s.seatIndex !== actorSeatIndex
    )
    .map((s) => s.seatIndex);
}

export function legalTargetsForRole(
  seats: InternalSeat[],
  actorSeatIndex: number,
  roleId: RoleId
): number[] {
  const actor = seats[actorSeatIndex];
  if (!actor?.alive || !actor.roleId) return [];
  if (
    roleId === "herbalist" ||
    roleId === "seer" ||
    roleId === "confessor" ||
    roleId === "binder"
  ) {
    return seats
      .filter((s) => s.alive && !s.castOutImmune && s.seatIndex !== actorSeatIndex)
      .map((s) => s.seatIndex);
  }
  if (roleId === "mad_prophet") {
    return legalMadProphetTargets(seats, actorSeatIndex);
  }
  if (roleId === "matriarch") {
    return seats
      .filter((s) => s.alive && !s.castOutImmune && s.seatIndex !== actorSeatIndex)
      .map((s) => s.seatIndex);
  }
  if (
    roleId === "witch" ||
    (factionOf(roleId) === "coven" && !isCovenMasqueradeRole(roleId))
  ) {
    return legalCovenKillTargets(seats);
  }
  if (roleId === "constable") {
    return seats
      .filter((s) => s.alive && !s.castOutImmune && s.seatIndex !== actorSeatIndex)
      .map((s) => s.seatIndex);
  }
  return [];
}

/** Majority coven kill target; null = no majority / no votes */
export function resolveCovenKillTarget(
  seats: InternalSeat[],
  covenVotes: Map<number, number | null>
): number | null {
  const tallies = new Map<number, number>();
  for (const seat of seats) {
    if (!seatParticipatesInCovenKillVote(seat)) continue;
    const vote = covenVotes.get(seat.seatIndex);
    if (vote === undefined || vote === null) continue;
    tallies.set(vote, (tallies.get(vote) ?? 0) + 1);
  }
  let bestTarget: number | null = null;
  let bestCount = 0;
  let tie = false;
  for (const [target, count] of tallies) {
    if (count > bestCount) {
      bestCount = count;
      bestTarget = target;
      tie = false;
    } else if (count === bestCount && count > 0) {
      tie = true;
    }
  }
  const activeCoven = seats.filter((s) => seatParticipatesInCovenKillVote(s)).length;
  const majority = Math.floor(activeCoven / 2) + 1;
  if (bestCount < majority || tie) return null;
  return bestTarget;
}

/**
 * End-of-night resolution — protects before kills, then investigations stored for dawn private reveal.
 * docs/automated-cantor.md: blocks → protects → kills → investigates (v1: protect + kill + seer only)
 */
function isUntouchableTonight(seat: InternalSeat | undefined): boolean {
  return !!seat?.alive && seat.castOutImmune;
}

export function resolveNight(
  seats: InternalSeat[],
  actions: NightActionRecord,
  allowCovenKill: boolean
): NightResolution {
  const killed = new Set<number>();
  let ritualFailed = false;
  const seerResults = new Map<number, { targetSeatIndex: number; hint: string }>();

  let covenTarget: number | null = null;
  if (allowCovenKill) {
    covenTarget = resolveCovenKillTarget(seats, actions.covenVotes);
    if (covenTarget !== null) {
      const protectedSeat =
        actions.herbalistPassed || actions.herbalistTarget === null
          ? null
          : actions.herbalistTarget;
      if (protectedSeat === covenTarget) {
        ritualFailed = true;
      } else if (seats[covenTarget]?.alive && !isUntouchableTonight(seats[covenTarget])) {
        killed.add(covenTarget);
      } else if (isUntouchableTonight(seats[covenTarget ?? -1])) {
        ritualFailed = true;
      }
    }
  }

  if (
    !actions.madProphetPassed &&
    actions.madProphetTarget !== null &&
    seats[actions.madProphetTarget]?.alive &&
    !isUntouchableTonight(seats[actions.madProphetTarget])
  ) {
    const salved =
      !actions.herbalistPassed &&
      actions.herbalistTarget !== null &&
      actions.herbalistTarget === actions.madProphetTarget;
    if (!salved) {
      killed.add(actions.madProphetTarget);
    }
  }

  let herbalistSalveUnusedOnTarget: number | null = null;
  if (!actions.herbalistPassed && actions.herbalistTarget !== null) {
    const salveIdx = actions.herbalistTarget;
    const madProphetAimed =
      !actions.madProphetPassed && actions.madProphetTarget === salveIdx;
    const covenAimed = covenTarget === salveIdx;
    if (!madProphetAimed && !covenAimed) {
      herbalistSalveUnusedOnTarget = salveIdx;
    }
  }

  return {
    killedSeatIndices: [...killed],
    ritualFailed,
    herbalistSalveUnusedOnTarget,
    seerResults,
  };
}