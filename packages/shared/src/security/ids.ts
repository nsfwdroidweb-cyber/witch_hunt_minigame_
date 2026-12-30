const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Lobby ids are UUIDs issued by the server. */
export function isValidLobbyId(id: string): boolean {
  if (typeof id !== "string" || id.length > 64) return false;
  return UUID_RE.test(id);
}

const PLAYER_ID_SAFE_RE = /^[a-zA-Z0-9_-]{4,128}$/;

/** Player ids: UUID, dev-bot-*, or platform-safe opaque id (no spaces/quotes). */
export function isValidPlayerId(id: string): boolean {
  if (typeof id !== "string" || id.length > 128 || id.length < 4) return false;
  if (id.startsWith("dev-bot-")) return /^dev-bot-[a-z0-9_-]+$/.test(id);
  if (UUID_RE.test(id)) return true;
  return PLAYER_ID_SAFE_RE.test(id);
}

export function isValidQueueTicket(ticket: string): boolean {
  return typeof ticket === "string" && ticket.length <= 64 && UUID_RE.test(ticket);
}