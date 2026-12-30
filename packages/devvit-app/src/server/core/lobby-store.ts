import { redis } from "@devvit/web/server";
import {
  DISPLAY_NAME_MAX,
  DISPLAY_NAME_MIN,
  validateDisplayName,
} from "@witch-hunt/shared";
import { touchLobbyPresence } from "./lobby-presence.js";

const SEATS_MAX = 8;

function lobbyKey(postId: string): string {
  return `wh:lobby:${postId}`;
}

function seatKey(postId: string, seatIndex: number): string {
  return `wh:seat:${postId}:${seatIndex}`;
}

export type LobbySnapshot = {
  seatsFilled: number;
  seatsMax: number;
  lobbyStatus: "waiting" | "open";
};

export type SeatPublic = {
  seatIndex: number;
  displayName: string | null;
};

export type LobbyOccupant = {
  seatIndex: number;
  userId: string;
  displayName: string;
};

export async function readLobbyOccupants(postId: string): Promise<LobbyOccupant[]> {
  const names = await redis.hGetAll(lobbyKey(postId));
  const occupants: LobbyOccupant[] = [];
  for (let i = 0; i < SEATS_MAX; i++) {
    const userId = await redis.get(seatKey(postId, i));
    if (!userId) continue;
    const nameField = names[`seat:${i}:name`];
    occupants.push({
      seatIndex: i,
      userId,
      displayName: nameField ?? "Pilgrim",
    });
  }
  return occupants;
}

export async function readLobbySeats(postId: string): Promise<SeatPublic[]> {
  const names = await redis.hGetAll(lobbyKey(postId));
  const seats: SeatPublic[] = [];
  for (let i = 0; i < SEATS_MAX; i++) {
    const occupant = await redis.get(seatKey(postId, i));
    const nameField = names[`seat:${i}:name`];
    seats.push({
      seatIndex: i,
      displayName: occupant ? (nameField ?? "Pilgrim") : null,
    });
  }
  return seats;
}

export async function readLobbySnapshot(postId: string): Promise<LobbySnapshot> {
  let filled = 0;
  for (let i = 0; i < SEATS_MAX; i++) {
    const occupant = await redis.get(seatKey(postId, i));
    if (occupant) filled++;
  }
  return {
    seatsFilled: filled,
    seatsMax: SEATS_MAX,
    lobbyStatus: filled >= SEATS_MAX ? "open" : "waiting",
  };
}

export async function joinLobbySeat(
  postId: string,
  userId: string,
  rawDisplayName: string
): Promise<{ ok: true; seatIndex: number; displayName: string } | { ok: false; message: string }> {
  const validated = validateDisplayName(rawDisplayName.trim());
  if (!validated.ok) {
    return { ok: false, message: validated.code };
  }
  if (
    validated.name.length < DISPLAY_NAME_MIN ||
    validated.name.length > DISPLAY_NAME_MAX
  ) {
    return { ok: false, message: "Display name length invalid" };
  }

  for (let i = 0; i < SEATS_MAX; i++) {
    const key = seatKey(postId, i);
    const existing = await redis.get(key);
    if (existing === userId) {
      await redis.hSet(lobbyKey(postId), { [`seat:${i}:name`]: validated.name });
      await touchLobbyPresence(postId, userId);
      return { ok: true, seatIndex: i, displayName: validated.name };
    }
    if (!existing) {
      await redis.set(key, userId);
      await redis.hSet(lobbyKey(postId), { [`seat:${i}:name`]: validated.name });
      await touchLobbyPresence(postId, userId);
      return { ok: true, seatIndex: i, displayName: validated.name };
    }
  }
  return { ok: false, message: "Circle is full" };
}

export async function vacateLobbySeat(postId: string, userId: string): Promise<boolean> {
  for (let i = 0; i < SEATS_MAX; i++) {
    const key = seatKey(postId, i);
    const existing = await redis.get(key);
    if (existing === userId) {
      await redis.del(key);
      await redis.hDel(lobbyKey(postId), [`seat:${i}:name`]);
      return true;
    }
  }
  return false;
}

export async function findLobbySeatForUser(
  postId: string,
  userId: string
): Promise<LobbyOccupant | null> {
  const occupants = await readLobbyOccupants(postId);
  return occupants.find((o) => o.userId === userId) ?? null;
}

export async function updateLobbySeatDisplayName(
  postId: string,
  userId: string,
  displayName: string
): Promise<boolean> {
  for (let i = 0; i < SEATS_MAX; i++) {
    const key = seatKey(postId, i);
    const existing = await redis.get(key);
    if (existing === userId) {
      await redis.hSet(lobbyKey(postId), { [`seat:${i}:name`]: displayName });
      return true;
    }
  }
  return false;
}