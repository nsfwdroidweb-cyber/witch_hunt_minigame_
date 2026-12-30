import { createHmac, timingSafeEqual } from "node:crypto";
import type { SessionClaims, SessionToken } from "@witch-hunt/shared";
import { isSessionClaims } from "@witch-hunt/shared";

function b64urlEncode(data: string): string {
  return Buffer.from(data, "utf8").toString("base64url");
}

function b64urlDecode(data: string): string {
  return Buffer.from(data, "base64url").toString("utf8");
}

export function signSessionToken(claims: SessionClaims, secret: string): SessionToken {
  const payload = b64urlEncode(JSON.stringify(claims));
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export type VerifySessionTokenResult =
  | { ok: true; claims: SessionClaims }
  | { ok: false; reason: "malformed" | "bad_sig" | "expired" };

export function verifySessionToken(
  token: SessionToken,
  secret: string
): VerifySessionTokenResult {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return { ok: false, reason: "malformed" };
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: "bad_sig" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(b64urlDecode(payload));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!isSessionClaims(parsed)) return { ok: false, reason: "malformed" };
  const nowSec = Math.floor(Date.now() / 1000);
  if (parsed.exp < nowSec) return { ok: false, reason: "expired" };
  return { ok: true, claims: parsed };
}