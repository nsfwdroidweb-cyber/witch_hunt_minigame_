import type { IncomingMessage, ServerResponse } from "node:http";

export const MAX_JSON_BODY_BYTES = 64 * 1024;

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
  "Cross-Origin-Resource-Policy": "same-site",
};

export function applySecurityHeaders(res: ServerResponse): void {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!res.getHeader(key)) {
      res.setHeader(key, value);
    }
  }
}

function isLocalReverseProxy(remote: string): boolean {
  return remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1";
}

/** Trust forwarded client IP only from local reverse proxy (Caddy). */
export function clientIp(req: IncomingMessage): string {
  const remote = req.socket?.remoteAddress ?? "unknown";
  if (!isLocalReverseProxy(remote)) return remote;

  const xReal = req.headers["x-real-ip"];
  if (typeof xReal === "string" && xReal.trim()) {
    return xReal.split(",")[0]!.trim();
  }
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    const first = xff.split(",")[0]!.trim();
    if (first) return first;
  }
  return remote;
}

type Bucket = { count: number; resetAtMs: number };

export class SlidingWindowRateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(
    private maxRequests: number,
    private windowMs: number
  ) {}

  allow(key: string): boolean {
    const now = Date.now();
    const bucket = this.buckets.get(key);
    if (!bucket || now >= bucket.resetAtMs) {
      this.buckets.set(key, { count: 1, resetAtMs: now + this.windowMs });
      return true;
    }
    if (bucket.count >= this.maxRequests) return false;
    bucket.count += 1;
    return true;
  }
}

export async function readBoundedJsonBody(
  req: IncomingMessage,
  maxBytes = MAX_JSON_BODY_BYTES
): Promise<{ ok: true; value: unknown } | { ok: false; code: "body_too_large" | "bad_json" }> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      // Drain remainder so the connection can be reused cleanly.
      for await (const _ of req) {
        /* discard */
      }
      return { ok: false, code: "body_too_large" };
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return { ok: true, value: {} };
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false, code: "bad_json" };
  }
}

export function assertProductionSecrets(): void {
  if (process.env.NODE_ENV !== "production") return;
  const join = process.env.JOIN_TOKEN_SECRET ?? "";
  const session = process.env.SESSION_TOKEN_SECRET ?? "";
  const weak = new Set([
    "",
    "dev-join-secret-change-me",
    "replace-with-openssl-rand-hex-32",
  ]);
  if (weak.has(join) || weak.has(session)) {
    throw new Error(
      "Refusing to start: set strong JOIN_TOKEN_SECRET and SESSION_TOKEN_SECRET in production"
    );
  }
  if (process.env.FB_APP_SECRET === "dev" || process.env.REDDIT_CLIENT_ID === "dev") {
    throw new Error("Refusing to start: dev platform auth secrets are not allowed in production");
  }
  if (process.env.MATCH_ID?.trim()) {
    throw new Error("Refusing to start: unset MATCH_ID in production (legacy query join is dev-only)");
  }
}

export function devLobbyCreateAllowed(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ALLOW_DEV_LOBBY_CREATE === "1";
}

export function devPlatformAuthAllowed(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ALLOW_DEV_PLATFORM_AUTH === "1";
}