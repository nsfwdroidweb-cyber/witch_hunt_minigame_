import { isValidLobbyId } from "@witch-hunt/shared";
import type { Redis } from "ioredis";
import type { MatchRoom } from "../match-room.js";
import type { RoomHostInfo, RoomRegistry } from "./room-registry.js";

const ROOM_KEY_PREFIX = "room:";

function roomKey(lobbyId: string): string {
  return `${ROOM_KEY_PREFIX}${lobbyId}`;
}

/**
 * Horizontal scale: local MatchRoom map + Redis lobbyId → workerId/wsBaseUrl with TTL.
 */
export class RedisRoomRegistry implements RoomRegistry {
  private rooms = new Map<string, MatchRoom>();

  constructor(
    private redis: Redis,
    private localWorkerId: string,
    private wsBaseUrl: string,
    private roomTtlSec = 60 * 60 * 24
  ) {}

  workerId(): string {
    return this.localWorkerId;
  }

  registerLocalRoom(lobbyId: string, room: MatchRoom): void {
    if (!isValidLobbyId(lobbyId)) {
      throw new Error("invalid lobby id for registry");
    }
    this.rooms.set(lobbyId, room);
    const payload: RoomHostInfo = {
      workerId: this.localWorkerId,
      wsBaseUrl: this.wsBaseUrl,
    };
    void this.redis.set(roomKey(lobbyId), JSON.stringify(payload), "EX", this.roomTtlSec);
  }

  unregisterLocalRoom(lobbyId: string): void {
    this.rooms.delete(lobbyId);
    if (isValidLobbyId(lobbyId)) {
      void this.redis.del(roomKey(lobbyId));
    }
  }

  getLocalRoom(lobbyId: string): MatchRoom | undefined {
    return this.rooms.get(lobbyId);
  }

  async resolveRoomHost(lobbyId: string): Promise<RoomHostInfo | null> {
    if (!isValidLobbyId(lobbyId)) return null;
    const raw = await this.redis.get(roomKey(lobbyId));
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as RoomHostInfo;
      if (typeof parsed.workerId === "string" && typeof parsed.wsBaseUrl === "string") {
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  listLocalLobbyIds(): string[] {
    return [...this.rooms.keys()];
  }
}