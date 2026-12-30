import { describe, expect, it } from "vitest";
import { InMemoryRoomRegistry } from "./in-memory-room-registry.js";
import type { RoomRegistry } from "./room-registry.js";
import { MatchRoom } from "../match-room.js";

const auth = { joinSecret: "x", allowLegacyQueryJoin: false };

function exerciseRegistry(registry: RoomRegistry): void {
  const room = new MatchRoom("lobby-1", auth);
  registry.registerLocalRoom("lobby-1", room);
  expect(registry.getLocalRoom("lobby-1")).toBe(room);
  registry.unregisterLocalRoom("lobby-1");
  expect(registry.getLocalRoom("lobby-1")).toBeUndefined();
}

describe("RoomRegistry", () => {
  it("InMemoryRoomRegistry implements register and lookup", () => {
    exerciseRegistry(new InMemoryRoomRegistry("w1"));
  });

  it("InMemoryRoomRegistry workerId is stable", () => {
    const r = new InMemoryRoomRegistry("worker-test");
    expect(r.workerId()).toBe("worker-test");
  });
});