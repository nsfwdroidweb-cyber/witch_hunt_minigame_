import { redis } from "@devvit/web/server";
import { RATE_LIMIT_SPECS, type RateLimitGroup } from "./http-limits.js";
import { SlidingWindowRateLimiter } from "./sliding-window.js";

const memoryFallback = new Map<RateLimitGroup, SlidingWindowRateLimiter>();

function memoryLimiter(group: RateLimitGroup): SlidingWindowRateLimiter {
  let limiter = memoryFallback.get(group);
  if (!limiter) {
    const spec = RATE_LIMIT_SPECS[group];
    limiter = new SlidingWindowRateLimiter(spec.max, spec.windowMs);
    memoryFallback.set(group, limiter);
  }
  return limiter;
}

function rateLimitKey(group: RateLimitGroup, userId: string, postId: string | null): string {
  return `wh:http-rl:v1:${group}:${userId}:${postId ?? "_"}`;
}

/**
 * Per-user (and optional post) fixed window via Redis incr + TTL.
 * Falls back to in-memory limiter if Redis errors (single-instance only).
 */
export async function checkUserRateLimit(
  group: RateLimitGroup,
  userId: string,
  postId: string | null = null
): Promise<boolean> {
  const spec = RATE_LIMIT_SPECS[group];
  const windowSec = Math.max(1, Math.ceil(spec.windowMs / 1000));
  const key = rateLimitKey(group, userId, postId);

  try {
    const count = await redis.incrBy(key, 1);
    if (count === 1) {
      await redis.expire(key, windowSec);
    }
    return count <= spec.max;
  } catch {
    return memoryLimiter(group).allow(key);
  }
}