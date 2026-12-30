import { randomUUID } from "node:crypto";
import { LOBBY_SIZE } from "@witch-hunt/shared";
import type { LobbyService } from "../lobby/lobby-service.js";
import type { SessionService } from "../auth/session-service.js";

export type QueueTicketState = "queued" | "matched" | "cancelled";

export type QueueEntry = {
  ticket: string;
  displayName: string;
  playerId: string;
  enqueuedAt: number;
  state: QueueTicketState;
  position: number;
  lobbyId?: string;
  playerToken?: string;
  seatIndex?: number;
};

export type EnqueueResult =
  | { ok: true; queueTicket: string; position: number }
  | { ok: false; code: "invalid_session" | "already_queued" };

export type EnqueueInput = {
  displayName: string;
  playerId?: string;
  sessionToken?: string;
};

export class MatchmakingService {
  private queue: QueueEntry[] = [];
  private ticketIndex = new Map<string, QueueEntry>();

  constructor(
    private lobbies: LobbyService,
    private sessions: SessionService
  ) {}

  enqueue(input: EnqueueInput): EnqueueResult {
    const displayName =
      typeof input.displayName === "string" && input.displayName.trim()
        ? input.displayName.trim().slice(0, 32)
        : "Pilgrim";

    let playerId = this.sessions.resolvePlayerId(input.sessionToken, input.playerId);
    if (input.sessionToken && !playerId) {
      return { ok: false, code: "invalid_session" };
    }
    if (!playerId) playerId = randomUUID();

    if ([...this.ticketIndex.values()].some((e) => e.playerId === playerId && e.state === "queued")) {
      return { ok: false, code: "already_queued" };
    }

    const ticket = randomUUID();
    const entry: QueueEntry = {
      ticket,
      displayName,
      playerId,
      enqueuedAt: Date.now(),
      state: "queued",
      position: this.queue.length + 1,
    };
    this.queue.push(entry);
    this.ticketIndex.set(ticket, entry);
    void this.tryFillBatch();
    return { ok: true, queueTicket: ticket, position: entry.position };
  }

  cancel(ticket: string): boolean {
    const entry = this.ticketIndex.get(ticket);
    if (!entry || entry.state !== "queued") return false;
    entry.state = "cancelled";
    const idx = this.queue.indexOf(entry);
    if (idx >= 0) this.queue.splice(idx, 1);
    this.recomputePositions();
    return true;
  }

  getStatus(ticket: string): QueueEntry | null {
    return this.ticketIndex.get(ticket) ?? null;
  }

  /** Exposed for tests and optional background tick. */
  async tryFillBatch(): Promise<void> {
    while (this.queuedCount() >= LOBBY_SIZE) {
      const batch = this.takeNextQueued(LOBBY_SIZE);
      if (batch.length < LOBBY_SIZE) break;
      const { lobbyId } = this.lobbies.createLobby();
      for (const entry of batch) {
        const joined = await this.lobbies.joinLobby(lobbyId, entry.displayName, entry.playerId);
        if (!joined.ok) {
          entry.state = "cancelled";
          continue;
        }
        entry.state = "matched";
        entry.lobbyId = joined.lobbyId;
        entry.playerToken = joined.playerToken;
        entry.seatIndex = joined.seatIndex;
      }
    }
    this.recomputePositions();
  }

  queuedCount(): number {
    return this.queue.filter((e) => e.state === "queued").length;
  }

  private takeNextQueued(n: number): QueueEntry[] {
    const out: QueueEntry[] = [];
    for (let i = 0; i < this.queue.length && out.length < n; i++) {
      const e = this.queue[i]!;
      if (e.state === "queued") out.push(e);
    }
    return out;
  }

  private recomputePositions(): void {
    let pos = 1;
    for (const e of this.queue) {
      if (e.state === "queued") {
        e.position = pos;
        pos += 1;
      }
    }
  }
}