import { describe, expect, it } from "vitest";
import { LOBBY_SIZE } from "@witch-hunt/shared";
import { verifyJoinToken } from "../auth/join-token.js";
import { InMemoryRoomRegistry } from "../registry/in-memory-room-registry.js";
import { LobbyService } from "./lobby-service.js";

const auth = { joinSecret: "test-secret", allowLegacyQueryJoin: false };

describe("LobbyService", () => {
  it("rejects 9th join", async () => {
    const registry = new InMemoryRoomRegistry();
    const service = new LobbyService(registry, "test-secret", null, auth);
    const { lobbyId } = service.createLobby();
    for (let i = 0; i < LOBBY_SIZE; i++) {
      const r = await service.joinLobby(lobbyId, `P${i}`);
      expect(r.ok).toBe(true);
    }
    const ninth = await service.joinLobby(lobbyId, "P9");
    expect(ninth.ok).toBe(false);
    if (!ninth.ok) expect(ninth.code).toBe("not_lobby");
  });

  it("bootstraps 10 browser lobbies and lists only non-full", async () => {
    const registry = new InMemoryRoomRegistry();
    const service = new LobbyService(registry, "test-secret", null, auth);
    service.configureLobbyPool(10, 32);
    const { created } = service.replenishOpenLobbyPool();
    expect(created).toBe(10);
    expect(service.listBrowserLobbies(10)).toHaveLength(10);
    const again = service.replenishOpenLobbyPool();
    expect(again.created).toBe(0);
  });

  it("adds lobby 11 when a table reaches 8 players", async () => {
    const registry = new InMemoryRoomRegistry();
    const service = new LobbyService(registry, "test-secret", null, auth);
    service.configureLobbyPool(10, 32);
    service.replenishOpenLobbyPool();
    const lobbyId = service.listBrowserLobbies(1)[0]!.lobbyId;
    for (let i = 0; i < LOBBY_SIZE; i++) {
      await service.joinLobby(lobbyId, `P${i}`);
    }
    expect(registry.listLocalLobbyIds().length).toBeGreaterThanOrEqual(11);
    expect(service.listBrowserLobbies(10).length).toBe(10);
  });

  it("leaveLobby vacates a staged seat in lobby phase", async () => {
    const registry = new InMemoryRoomRegistry();
    const service = new LobbyService(registry, "test-secret", null, auth);
    const { lobbyId } = service.createLobby();
    const joined = await service.joinLobby(lobbyId, "Sky", "player-1");
    expect(joined.ok).toBe(true);
    expect(service.getStatus(lobbyId)?.fillCount).toBe(1);
    expect(service.leaveLobby(lobbyId, "player-1")).toBe("ok");
    expect(service.getStatus(lobbyId)?.fillCount).toBe(0);
  });

  it("issues tokens that verify for the lobby", async () => {
    const registry = new InMemoryRoomRegistry();
    const service = new LobbyService(registry, "test-secret", null, auth);
    const { lobbyId } = service.createLobby();
    const joined = await service.joinLobby(lobbyId, "Sky");
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    const verified = verifyJoinToken(joined.playerToken, "test-secret");
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.claims.lobbyId).toBe(lobbyId);
      expect(verified.claims.playerId).toBe(joined.playerId);
    }
  });
});