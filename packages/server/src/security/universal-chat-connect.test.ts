import { describe, expect, it } from "vitest";
import { SessionService } from "../auth/session-service.js";
import { resolveUniversalChatIdentity } from "./universal-chat-connect.js";

describe("resolveUniversalChatIdentity", () => {
  it("rejects missing session token", () => {
    const sessions = new SessionService("test-secret");
    const r = resolveUniversalChatIdentity(sessions, null, "Sky");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("session_token_required");
  });

  it("binds playerId to session claims", () => {
    const sessions = new SessionService("test-secret");
    const created = sessions.createSession({
      platform: "dev",
      displayName: "Alice",
      playerId: "11111111-1111-4111-8111-111111111111",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const r = resolveUniversalChatIdentity(sessions, created.sessionToken, "Alice");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.playerId).toBe("11111111-1111-4111-8111-111111111111");
      expect(r.displayName).toBe("Alice");
      expect(r.canSendChat).toBe(true);
    }
  });
});