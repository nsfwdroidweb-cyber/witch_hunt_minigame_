/** Max HTTP JSON body (droplet `http-security.ts` parity). */
export const MAX_JSON_BODY_BYTES = 64 * 1024;

/** Max gameplay/chat payload size (droplet `ws-limits.ts` parity). */
export const MAX_WS_MESSAGE_BYTES = 16 * 1024;

/** High-frequency match messages — `ws-rate-limit.ts` parity. */
export const MATCH_MSG_RATE_MAX = 35;
export const MATCH_MSG_RATE_WINDOW_MS = 10_000;

/** General match/lobby writes — droplet `apiWriteLimiter` parity. */
export const MATCH_WRITE_RATE_MAX = 40;
export const MATCH_WRITE_RATE_WINDOW_MS = 60_000;

/** Presence heartbeat (~30s client interval). */
export const MATCH_PRESENCE_RATE_MAX = 15;
export const MATCH_PRESENCE_RATE_WINDOW_MS = 60_000;

export type RateLimitGroup = "match_msg" | "match_write" | "match_presence";

export type RateLimitSpec = { max: number; windowMs: number };

export const RATE_LIMIT_SPECS: Record<RateLimitGroup, RateLimitSpec> = {
  match_msg: { max: MATCH_MSG_RATE_MAX, windowMs: MATCH_MSG_RATE_WINDOW_MS },
  match_write: { max: MATCH_WRITE_RATE_MAX, windowMs: MATCH_WRITE_RATE_WINDOW_MS },
  match_presence: { max: MATCH_PRESENCE_RATE_MAX, windowMs: MATCH_PRESENCE_RATE_WINDOW_MS },
};

export type SecurityErrorCode =
  | "rate_limited"
  | "body_too_large"
  | "bad_json"
  | "message_too_large";

export function wsPayloadTooLarge(serialized: string): boolean {
  return Buffer.byteLength(serialized, "utf8") > MAX_WS_MESSAGE_BYTES;
}