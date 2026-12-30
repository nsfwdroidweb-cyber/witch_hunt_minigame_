import type { MatchRoom } from "../match-room.js";
import type { RoomHostInfo, RoomRegistry } from "./room-registry.js";

/**
 * Single Node process: all lobbies live in this memory map.
 * Multi-instance: use RedisRoomRegistry + sticky load balancer (see docs/server-operations.md).
 */
export class InMemoryRoomRegistry implements RoomRegistry {
  private rooms = new Map<string, MatchRoom>();

  constructor(private localWorkerId = "local") {}

  workerId(): string {
    return this.localWorkerId;
  }

  registerLocalRoom(lobbyId: string, room: MatchRoom): void {
    this.rooms.set(lobbyId, room);
  }

  unregisterLocalRoom(lobbyId: string): void {
    this.rooms.delete(lobbyId);
  }

  getLocalRoom(lobbyId: string): MatchRoom | undefined {
    return this.rooms.get(lobbyId);
  }

  async resolveRoomHost(_lobbyId: string): Promise<RoomHostInfo | null> {
    return null;
  }

  listLocalLobbyIds(): string[] {
    return [...this.rooms.keys()];
  }
}