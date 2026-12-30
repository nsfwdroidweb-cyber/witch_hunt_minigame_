/** Platform session — issued by POST /api/auth/session before lobby/queue join */
export type SessionPlatform = "facebook" | "reddit" | "dev" | "web";

export type SessionClaims = {
  playerId: string;
  displayName: string;
  platform: SessionPlatform;
  /** Unix seconds */
  exp: number;
};

export type SessionToken = string;

export const SESSION_TOKEN_TTL_SEC = 60 * 60; // 1h

export function isSessionClaims(value: unknown): value is SessionClaims {
  if (!value || typeof value !== "object") return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.playerId === "string" &&
    typeof o.displayName === "string" &&
    (o.platform === "facebook" ||
      o.platform === "reddit" ||
      o.platform === "dev" ||
      o.platform === "web") &&
    typeof o.exp === "number"
  );
}