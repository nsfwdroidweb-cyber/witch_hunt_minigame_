import { describe, expect, it } from "vitest";
import { isValidLobbyId, isValidPlayerId, isValidQueueTicket } from "./ids.js";

describe("id validators", () => {
  it("accepts lobby UUIDs", () => {
    expect(isValidLobbyId("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
  });

  it("rejects injection-like lobby ids", () => {
    expect(isValidLobbyId("'; DROP TABLE users;--")).toBe(false);
    expect(isValidLobbyId("../../../etc/passwd")).toBe(false);
    expect(isValidLobbyId("")).toBe(false);
  });

  it("accepts player UUIDs, dev-bot ids, and platform opaque ids", () => {
    expect(isValidPlayerId("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isValidPlayerId("dev-bot-7")).toBe(true);
    expect(isValidPlayerId("fb-user")).toBe(true);
    expect(isValidPlayerId("stable-id")).toBe(true);
  });

  it("validates queue tickets as UUIDs", () => {
    expect(isValidQueueTicket("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isValidQueueTicket("not-a-uuid")).toBe(false);
  });
});