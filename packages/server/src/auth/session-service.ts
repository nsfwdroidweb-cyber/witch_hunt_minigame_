import { isValidPlayerId, SESSION_TOKEN_TTL_SEC } from "@witch-hunt/shared";
import { signSessionToken, verifySessionToken } from "./session-token.js";
import { verifyPlatformSession, type SessionRequestBody } from "./platform-auth.js";

export type CreateSessionResult =
  | { ok: true; sessionToken: string; playerId: string; displayName: string; platform: string }
  | { ok: false; httpStatus: number; error: string; message: string };

export class SessionService {
  constructor(private sessionSecret: string) {}

  createSession(body: SessionRequestBody): CreateSessionResult {
    const verified = verifyPlatformSession(body);
    if (!verified.ok) {
      const httpStatus = verified.code === "not_configured" ? 501 : 400;
      return {
        ok: false,
        httpStatus,
        error: verified.code,
        message: verified.message,
      };
    }
    const { playerId, displayName, platform } = verified.identity;
    const exp = Math.floor(Date.now() / 1000) + SESSION_TOKEN_TTL_SEC;
    const sessionToken = signSessionToken(
      { playerId, displayName, platform, exp },
      this.sessionSecret
    );
    return { ok: true, sessionToken, playerId, displayName, platform };
  }

  resolvePlayerId(sessionToken: string | undefined, fallbackPlayerId?: string): string | null {
    if (sessionToken) {
      const v = verifySessionToken(sessionToken, this.sessionSecret);
      if (!v.ok) return null;
      return v.claims.playerId;
    }
    if (fallbackPlayerId?.trim()) {
      const id = fallbackPlayerId.trim();
      return isValidPlayerId(id) ? id : null;
    }
    return null;
  }

  verifySessionToken(sessionToken: string) {
    return verifySessionToken(sessionToken, this.sessionSecret);
  }
}