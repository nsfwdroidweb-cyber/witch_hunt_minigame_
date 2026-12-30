import type { MatchRoom } from "../match-room.js";

export type RoomHostInfo = {
  workerId: string;
  /** WebSocket base URL e.g. wss://worker.example.com/ws */
  wsBaseUrl: string;
};

/** Resolves which worker hosts a lobby/match and registers local rooms. */
export interface RoomRegistry {
  registerLocalRoom(lobbyId: string, room: MatchRoom): void;
  unregisterLocalRoom(lobbyId: string): void;
  getLocalRoom(lobbyId: string): MatchRoom | undefined;
  /** Sticky routing metadata; null when unknown (in-memory single host uses local rooms only). */
  resolveRoomHost(lobbyId: string): Promise<RoomHostInfo | null>;
  /** This process worker id (for join routing). */
  workerId(): string;
  /** Lobby ids with a live MatchRoom on this worker (open-list API). */
  listLocalLobbyIds(): string[];
}