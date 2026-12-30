import type { Context } from "hono";
import type { ApiError } from "../../shared/api.js";
import { readBoundedJsonFromRequest } from "./bounded-json.js";
import type { RateLimitGroup, SecurityErrorCode } from "./http-limits.js";
import { checkUserRateLimit } from "./redis-rate-limit.js";

export function securityErrorResponse(
  c: Context,
  code: SecurityErrorCode,
  message: string,
  httpStatus: number
) {
  return c.json<ApiError>({ status: "error", message, code }, httpStatus);
}

export function bodyParseErrorResponse(c: Context, code: "body_too_large" | "bad_json") {
  if (code === "body_too_large") {
    return securityErrorResponse(c, "body_too_large", "Request body too large", 413);
  }
  return securityErrorResponse(c, "bad_json", "Invalid JSON", 400);
}

export async function enforceUserRateLimit(
  c: Context,
  group: RateLimitGroup,
  userId: string,
  postId: string | null
): Promise<Response | null> {
  const allowed = await checkUserRateLimit(group, userId, postId);
  if (allowed) return null;
  return securityErrorResponse(c, "rate_limited", "Slow down", 429);
}

export async function readBoundedJsonBody(c: Context) {
  return readBoundedJsonFromRequest(c);
}