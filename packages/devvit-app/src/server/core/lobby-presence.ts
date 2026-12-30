import { redis } from "@devvit/web/server";

/** Parity with droplet `LOBBY_SEAT_GHOST_MS` (`packages/server/src/match-room.ts`). */
export function lobbySeatGhostMs(): number {
  return Math.max(30_000, Number(process.env.LOBBY_SEAT_GHOST_SEC ?? 90) * 1000);
}

function presenceKey(postId: string, userId: string): string {
  return `wh:presence:${postId}:${userId}`;
}

export function shouldVacateLobbySeat(
  lastSeenMs: number | null,
  nowMs: number,
  ghostMs: number
): boolean {
  if (lastSeenMs === null) return true;
  return nowMs - lastSeenMs >= ghostMs;
}

export async function touchLobbyPresence(postId: string, userId: string): Promise<void> {
  await redis.set(presenceKey(postId, userId), String(Date.now()));
}

export async function clearLobbyPresence(postId: string, userId: string): Promise<void> {
  await redis.del(presenceKey(postId, userId));
}

export async function readLobbyPresence(
  postId: string,
  userId: string
): Promise<number | null> {
  const raw = await redis.get(presenceKey(postId, userId));
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}