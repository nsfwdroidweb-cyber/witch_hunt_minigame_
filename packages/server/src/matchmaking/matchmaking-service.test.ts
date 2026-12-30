import { describe, expect, it } from "vitest";
import { LOBBY_SIZE } from "@witch-hunt/shared";
import { SessionService } from "../auth/session-service.js";
import { InMemoryRoomRegistry } from "../registry/in-memory-room-registry.js";
import { LobbyService } from "../lobby/lobby-service.js";
import { MatchmakingService } from "./matchmaking-service.js";

const auth = { joinSecret: "test-secret", allowLegacyQueryJoin: false };

function makeMatchmaking() {
  const registry = new InMemoryRoomRegistry("worker-a");
  const lobbies = new LobbyService(registry, "test-secret", null, auth);
  const sessions = new SessionService("session-secret");
  return new MatchmakingService(lobbies, sessions);
}

describe("MatchmakingService", () => {
  it("fills a lobby when 8 players enqueue", async () => {
    const mm = makeMatchmaking();
    const tickets: string[] = [];
    for (let i = 0; i < LOBBY_SIZE; i++) {
      const r = mm.enqueue({ displayName: `P${i}`, playerId: `id-${i}` });
      expect(r.ok).toBe(true);
      if (r.ok) tickets.push(r.queueTicket);
    }
    await mm.tryFillBatch();
    const first = mm.getStatus(tickets[0]!);
    expect(first?.state).toBe("matched");
    expect(first?.lobbyId).toBeTruthy();
    expect(first?.playerToken).toBeTruthy();
    const sameLobby = tickets.every((t) => mm.getStatus(t)!.lobbyId === first!.lobbyId);
    expect(sameLobby).toBe(true);
  });

  it("uses session playerId when sessionToken provided", async () => {
    const mm = makeMatchmaking();
    const sessions = new SessionService("session-secret");
    const session = sessions.createSession({
      platform: "dev",
      displayName: "Sky",
      playerId: "stable-id",
    });
    expect(session.ok).toBe(true);
    if (!session.ok) return;
    const r = mm.enqueue({
      displayName: "Sky",
      sessionToken: session.sessionToken,
    });
    expect(r.ok).toBe(true);
    await mm.tryFillBatch();
    const entry = mm.getStatus(r.ok ? r.queueTicket : "");
    expect(entry?.playerId).toBe("stable-id");
  });

  it("reports queue position before fill", () => {
    const mm = makeMatchmaking();
    const a = mm.enqueue({ displayName: "A", playerId: "a" });
    const b = mm.enqueue({ displayName: "B", playerId: "b" });
    expect(a.ok && b.ok).toBe(true);
    if (a.ok) expect(a.position).toBe(1);
    if (b.ok) expect(b.position).toBe(2);
  });
});