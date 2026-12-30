import { isValidPlayerId, validateDisplayName } from "@witch-hunt/shared";
import type { SessionService } from "../auth/session-service.js";

export type UniversalChatIdentity =
  | { ok: true; playerId: string; displayName: string; canSendChat: boolean }
  | { ok: false; reason: string };

/**
 * Universal chat requires a valid session token — playerId comes from claims only.
 */
export function resolveUniversalChatIdentity(
  sessions: SessionService,
  sessionToken: string | null | undefined,
  queryDisplayName: string | null | undefined
): UniversalChatIdentity {
  const token = typeof sessionToken === "string" ? sessionToken.trim() : "";
  if (!token) {
    return { ok: false, reason: "session_token_required" };
  }
  const verified = sessions.verifySessionToken(token);
  if (!verified.ok) {
    return { ok: false, reason: `invalid_session:${verified.reason}` };
  }
  const { playerId, displayName: claimName } = verified.claims;
  if (!isValidPlayerId(playerId)) {
    return { ok: false, reason: "invalid_session:player" };
  }

  let displayName = "";
  let canSendChat = false;
  const rawName =
    (typeof queryDisplayName === "string" && queryDisplayName.trim()) ||
    (typeof claimName === "string" && claimName.trim()) ||
    "";
  if (rawName) {
    const parsed = validateDisplayName(rawName);
    if (parsed.ok) {
      displayName = parsed.name;
      canSendChat = true;
    }
  }

  return { ok: true, playerId, displayName, canSendChat };
}