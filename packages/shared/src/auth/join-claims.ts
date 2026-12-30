/** Signed join session — issued by POST /api/lobbies/:id/join */
export type JoinClaims = {
  playerId: string;
  lobbyId: string;
  /** Staging slot at HTTP join only — pillow assigned at Deal; do not use for auth */
  seatIndex?: number;
  /** Unix seconds */
  exp: number;
};

/** Opaque wire form of JoinClaims (HMAC-signed by server). */
export type PlayerToken = string;

export const JOIN_TOKEN_TTL_SEC = 60 * 60 * 24; // 24h

export function isJoinClaims(value: unknown): value is JoinClaims {
  if (!value || typeof value !== "object") return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.playerId === "string" &&
    typeof o.lobbyId === "string" &&
    typeof o.exp === "number" &&
    (o.seatIndex === undefined ||
      (typeof o.seatIndex === "number" &&
        Number.isInteger(o.seatIndex) &&
        o.seatIndex >= 0))
  );
}