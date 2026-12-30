import { LOBBY_SIZE } from "@witch-hunt/shared";

/** Lobbies shown in browser at once (not full). */
export const DEFAULT_BROWSER_LOBBY_COUNT = 10;
/** Hard cap on lobby-phase rooms on this worker. */
export const DEFAULT_MAX_LOBBY_COUNT = 32;

export function bootstrapLobbiesToCreate(
  totalLobbyPhaseCount: number,
  displayCount = DEFAULT_BROWSER_LOBBY_COUNT,
  maxTotal = DEFAULT_MAX_LOBBY_COUNT
): number {
  if (totalLobbyPhaseCount >= displayCount) return 0;
  return Math.min(displayCount - totalLobbyPhaseCount, maxTotal - totalLobbyPhaseCount);
}

/** After a lobby hits 8/8 (or deals), add the next table one at a time. */
export function lobbiesToAddAfterCapacityEvent(
  nonFullLobbyCount: number,
  totalLobbyPhaseCount: number,
  displayCount = DEFAULT_BROWSER_LOBBY_COUNT,
  maxTotal = DEFAULT_MAX_LOBBY_COUNT
): number {
  if (totalLobbyPhaseCount >= maxTotal) return 0;
  if (nonFullLobbyCount >= displayCount) return 0;
  return 1;
}

export function countNonFullLobbies(
  rows: readonly { fillCount: number }[]
): number {
  let n = 0;
  for (const row of rows) {
    if (row.fillCount < LOBBY_SIZE) n += 1;
  }
  return n;
}