import type { InternalSeat } from "./types.js";

export function dayVoteWeight(seat: InternalSeat): number {
  if (
    !seat.alive ||
    seat.castOutImmune ||
    seat.voteSilenced ||
    seat.voteBound ||
    !seat.roleId
  ) {
    return 0;
  }
  return seat.roleId === "elder" ? 2 : 1;
}

export function dayVoteProgress(
  seats: InternalSeat[],
  dayVoteLocked: Set<number>
): { submitted: number; eligible: number } {
  let submitted = 0;
  let eligible = 0;
  for (const seat of seats) {
    if (!seat.alive || seat.castOutImmune || !seat.playerId) continue;
    const w = dayVoteWeight(seat);
    eligible += w;
    if (dayVoteLocked.has(seat.seatIndex)) submitted += w;
  }
  return { submitted, eligible };
}

export type DayVoteResult =
  | { executed: number; tally: Record<number, number> }
  | { executed: null; tie: true; tally: Record<number, number> };

/**
 * Vendetta tie policy — docs/automated-cantor.md: tie for highest → no execution.
 */
export function tallyDayVotes(
  seats: InternalSeat[],
  votes: Map<number, number | null>
): DayVoteResult {
  const tally: Record<number, number> = {};
  for (const seat of seats) {
    if (!seat.alive) continue;
    const v = votes.get(seat.seatIndex);
    if (v === undefined || v === null) continue;
    if (!seats[v]?.alive || seats[v]?.castOutImmune) continue;
    tally[v] = (tally[v] ?? 0) + dayVoteWeight(seat);
  }

  let top = -1;
  let topSeats: number[] = [];
  for (const [seatIndex, count] of Object.entries(tally)) {
    const c = count;
    const idx = Number(seatIndex);
    if (c > top) {
      top = c;
      topSeats = [idx];
    } else if (c === top) {
      topSeats.push(idx);
    }
  }

  if (top <= 0 || topSeats.length !== 1) {
    return { executed: null, tie: true, tally };
  }
  return { executed: topSeats[0], tally };
}

/** Village Hag cast-out — any living seat except self. */
export function legalHagCastTargets(
  seats: InternalSeat[],
  hagSeatIndex: number
): number[] {
  return seats
    .filter(
      (s) => s.alive && !s.castOutImmune && s.seatIndex !== hagSeatIndex
    )
    .map((s) => s.seatIndex);
}