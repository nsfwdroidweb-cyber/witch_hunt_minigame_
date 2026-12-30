import { randomUUID } from "node:crypto";
import {
  JOIN_TOKEN_TTL_SEC,
  LOBBY_SIZE,
  type JoinClaims,
} from "@witch-hunt/shared";
import { signJoinToken } from "../auth/join-token.js";
import { MatchRoom, type MatchRoomAuth } from "../match-room.js";
import type { RoomRegistry } from "../registry/room-registry.js";
import {
  bootstrapLobbiesToCreate,
  countNonFullLobbies,
  DEFAULT_BROWSER_LOBBY_COUNT,
  DEFAULT_MAX_LOBBY_COUNT,
  lobbiesToAddAfterCapacityEvent,
} from "./open-lobby-pool.js";

export type CreateLobbyResult = { lobbyId: string };

export type JoinLobbyResult =
  | {
      ok: true;
      playerId: string;
      playerToken: string;
      seatIndex: number;
      lobbyId: string;
      wsUrl?: string;
    }
  | {
      ok: false;
      code: "not_found" | "lobby_full" | "not_lobby" | "wrong_worker";
      wsUrl?: string;
      workerId?: string;
    };

export type LobbyStatus = {
  lobbyId: string;
  fillCount: number;
  required: number;
  readyCount: number;
  phase: string;
  lobbyState: "open" | "filling" | "ready" | "in_match";
};

export class LobbyService {
  private browserCount = DEFAULT_BROWSER_LOBBY_COUNT;
  private maxLobbies = DEFAULT_MAX_LOBBY_COUNT;

  constructor(
    private registry: RoomRegistry,
    private joinSecret: string,
    private defaultLegacyMatchId: string | null,
    private roomAuth: MatchRoomAuth
  ) {}

  configureLobbyPool(browserCount: number, maxLobbies: number): void {
    this.browserCount = Math.min(64, Math.max(1, Math.floor(browserCount)));
    this.maxLobbies = Math.min(64, Math.max(this.browserCount, Math.floor(maxLobbies)));
  }

  private getOrCreateRoom(lobbyId: string): MatchRoom {
    let room = this.registry.getLocalRoom(lobbyId);
    if (!room) {
      room = new MatchRoom(lobbyId, this.roomAuth, {
        onLobbySealed: () => this.replenishOpenLobbyPool({ capacityEvent: true }),
      });
      this.registry.registerLocalRoom(lobbyId, room);
    }
    return room;
  }

  private destroyEmptyLobby(lobbyId: string): boolean {
    const room = this.registry.getLocalRoom(lobbyId);
    if (!room || room.engine.state.phase !== "lobby") return false;
    const fill = room.engine.state.seats.filter((s) => s.playerId !== null).length;
    if (fill > 0) return false;
    room.dispose();
    this.registry.unregisterLocalRoom(lobbyId);
    return true;
  }

  /**
   * Drop excess zero-player lobby shells so the browser shows ~browserCount tables, not soak leftovers.
   */
  pruneExcessEmptyLobbies(): number {
    let removed = 0;
    for (;;) {
      const current = this.listOpenLobbies(64);
      const openNonFull = current.filter((r) => r.fillCount < LOBBY_SIZE);
      const vacant = openNonFull
        .filter((r) => r.fillCount === 0)
        .sort((a, b) => a.lobbyId.localeCompare(b.lobbyId));
      if (openNonFull.length <= this.browserCount || vacant.length === 0) break;
      const victim = vacant[vacant.length - 1]!;
      if (!this.destroyEmptyLobby(victim.lobbyId)) break;
      removed += 1;
    }
    for (;;) {
      const current = this.listOpenLobbies(64);
      const vacant = current
        .filter((r) => r.fillCount === 0)
        .sort((a, b) => a.lobbyId.localeCompare(b.lobbyId));
      if (current.length <= this.maxLobbies || vacant.length === 0) break;
      const victim = vacant[vacant.length - 1]!;
      if (!this.destroyEmptyLobby(victim.lobbyId)) break;
      removed += 1;
    }
    return removed;
  }

  createLobby(): CreateLobbyResult {
    const lobbyId = randomUUID();
    this.getOrCreateRoom(lobbyId);
    return { lobbyId };
  }

  ensureLegacyDevLobby(): MatchRoom | null {
    if (!this.defaultLegacyMatchId) return null;
    return this.getOrCreateRoom(this.defaultLegacyMatchId);
  }

  legacyMatchId(): string | null {
    return this.defaultLegacyMatchId;
  }

  async joinLobby(
    lobbyId: string,
    displayName: string,
    playerId?: string
  ): Promise<JoinLobbyResult> {
    let room = this.registry.getLocalRoom(lobbyId);
    if (!room) {
      const host = await this.registry.resolveRoomHost(lobbyId);
      if (host && host.workerId !== this.registry.workerId()) {
        return {
          ok: false,
          code: "wrong_worker",
          wsUrl: host.wsBaseUrl,
          workerId: host.workerId,
        };
      }
      return { ok: false, code: "not_found" };
    }

    const id = playerId ?? randomUUID();
    const seatIndex = room.engine.join(id, displayName);
    if (seatIndex === null) {
      const phase = room.engine.state.phase;
      if (phase !== "lobby") return { ok: false, code: "not_lobby" };
      return { ok: false, code: "lobby_full" };
    }

    const exp = Math.floor(Date.now() / 1000) + JOIN_TOKEN_TTL_SEC;
    const claims: JoinClaims = { playerId: id, lobbyId, exp };
    const playerToken = signJoinToken(claims, this.joinSecret);
    const host = await this.registry.resolveRoomHost(lobbyId);
    const wsUrl = host?.wsBaseUrl;
    room.broadcast();
    if (room.engine.state.phase !== "lobby") {
      this.replenishOpenLobbyPool({ capacityEvent: true });
    } else {
      const fill = room.engine.state.seats.filter((s) => s.playerId !== null).length;
      if (fill >= LOBBY_SIZE) {
        this.replenishOpenLobbyPool({ capacityEvent: true });
      }
    }
    return { ok: true, playerId: id, playerToken, seatIndex, lobbyId, wsUrl };
  }

  getStatus(lobbyId: string): LobbyStatus | null {
    const room = this.registry.getLocalRoom(lobbyId);
    if (!room) return null;
    const st = room.engine.state;
    const fillCount = st.seats.filter((s) => s.playerId !== null).length;
    const readyCount = st.seats.filter((s) => s.ready).length;
    let lobbyState: LobbyStatus["lobbyState"] = "open";
    if (st.phase !== "lobby") lobbyState = "in_match";
    else if (fillCount >= LOBBY_SIZE) lobbyState = "ready";
    else if (fillCount > 0) lobbyState = "filling";

    return {
      lobbyId,
      fillCount,
      required: LOBBY_SIZE,
      readyCount,
      phase: st.phase,
      lobbyState,
    };
  }

  getRoom(lobbyId: string): MatchRoom | undefined {
    return this.registry.getLocalRoom(lobbyId);
  }

  leaveLobby(lobbyId: string, playerId: string): "ok" | "not_found" | "not_seated" {
    const room = this.registry.getLocalRoom(lobbyId);
    if (!room) return "not_found";
    return room.vacatePlayer(playerId) ? "ok" : "not_seated";
  }

  /** Lobby-phase seats only — bumps canvas nametags for connected match clients */
  updatePlayerDisplayName(playerId: string, displayName: string): number {
    let updated = 0;
    for (const lobbyId of this.registry.listLocalLobbyIds()) {
      const room = this.registry.getLocalRoom(lobbyId);
      if (!room) continue;
      if (room.engine.setDisplayName(playerId, displayName)) {
        room.broadcast();
        updated += 1;
      }
    }
    return updated;
  }

  replenishOpenLobbyPool(opts?: { capacityEvent?: boolean }): {
    created: number;
    pruned: number;
  } {
    const pruned = this.pruneExcessEmptyLobbies();
    const open = this.listOpenLobbies(64);
    const total = open.length;
    const nonFull = countNonFullLobbies(open);

    let createCount = bootstrapLobbiesToCreate(
      total,
      this.browserCount,
      this.maxLobbies
    );
    if (opts?.capacityEvent && total >= this.browserCount) {
      createCount += lobbiesToAddAfterCapacityEvent(
        nonFull,
        total,
        this.browserCount,
        this.maxLobbies
      );
    }
    createCount = Math.min(createCount, this.maxLobbies - total);
    let created = 0;
    for (let i = 0; i < createCount; i++) {
      this.createLobby();
      created += 1;
    }
    return { created, pruned };
  }

  /**
   * Browser list: not-full tables only, oldest first (Lobby 1 … Lobby 10), capped at browserCount.
   */
  listBrowserLobbies(limit = this.browserCount): LobbyStatus[] {
    return this.listOpenLobbies(64)
      .filter((row) => row.fillCount < LOBBY_SIZE)
      .sort((a, b) => a.lobbyId.localeCompare(b.lobbyId))
      .slice(0, limit);
  }

  /** Open lobbies on this worker — lobby phase, sorted newest first (UUID v4 ≈ random). */
  listOpenLobbies(limit = 32): LobbyStatus[] {
    const ids = this.registry.listLocalLobbyIds();
    const rows: LobbyStatus[] = [];
    for (const lobbyId of ids) {
      const status = this.getStatus(lobbyId);
      if (!status || status.phase !== "lobby") continue;
      rows.push(status);
    }
    rows.sort((a, b) => b.lobbyId.localeCompare(a.lobbyId));
    return rows.slice(0, limit);
  }
}