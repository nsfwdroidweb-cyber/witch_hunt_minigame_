import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatchRoom, type MatchRoomAuth } from "./match-room.js";

function mockWs() {
  return {
    readyState: 1,
    send: () => {},
    close: () => {},
  } as unknown as import("ws").default;
}

describe("MatchRoom lobby ghost seats", () => {
  const auth: MatchRoomAuth = {
    joinSecret: "test-secret",
    allowLegacyQueryJoin: true,
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("vacates a seated player with no websocket after the idle TTL", () => {
    const room = new MatchRoom("ghost-idle", auth);
    try {
      room.engine.join("player-a", "Alice");
      expect(room.engine.seatByPlayer("player-a")).toBeDefined();
      vi.advanceTimersByTime(91_000);
      expect(room.engine.seatByPlayer("player-a")).toBeUndefined();
    } finally {
      room.dispose();
    }
  });

  it("keeps the seat while a websocket is connected", () => {
    const room = new MatchRoom("ghost-live", auth);
    try {
      room.engine.join("player-b", "Bob");
      room.addConnection("player-b", mockWs());
      vi.advanceTimersByTime(120_000);
      expect(room.engine.seatByPlayer("player-b")).toBeDefined();
    } finally {
      room.dispose();
    }
  });

  it("defers lobby disconnect vacate until ghost TTL elapses", () => {
    const room = new MatchRoom("ghost-ws", auth);
    const ws = mockWs();
    try {
      room.engine.join("player-c", "Cara");
      room.addConnection("player-c", ws);
      room.handleDisconnect("player-c", ws);
      expect(room.engine.seatByPlayer("player-c")).toBeDefined();
      vi.advanceTimersByTime(30_000);
      expect(room.engine.seatByPlayer("player-c")).toBeDefined();
      vi.advanceTimersByTime(61_000);
      expect(room.engine.seatByPlayer("player-c")).toBeUndefined();
    } finally {
      room.dispose();
    }
  });
});