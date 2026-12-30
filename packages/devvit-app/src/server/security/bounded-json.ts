import type { Context } from "hono";
import { MAX_JSON_BODY_BYTES } from "./http-limits.js";
import type { SecurityErrorCode } from "./http-limits.js";

export type BoundedJsonResult =
  | { ok: true; value: unknown }
  | { ok: false; code: Extract<SecurityErrorCode, "body_too_large" | "bad_json"> };

export async function readBoundedJsonFromRequest(
  c: Context,
  maxBytes = MAX_JSON_BODY_BYTES
): Promise<BoundedJsonResult> {
  const contentLength = c.req.header("content-length");
  if (contentLength) {
    const n = Number.parseInt(contentLength, 10);
    if (Number.isFinite(n) && n > maxBytes) {
      return { ok: false, code: "body_too_large" };
    }
  }

  let raw: ArrayBuffer;
  try {
    raw = await c.req.arrayBuffer();
  } catch {
    return { ok: false, code: "bad_json" };
  }

  if (raw.byteLength > maxBytes) {
    return { ok: false, code: "body_too_large" };
  }

  if (raw.byteLength === 0) {
    return { ok: true, value: {} };
  }

  const text = new TextDecoder().decode(raw).trim();
  if (!text) {
    return { ok: true, value: {} };
  }

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, code: "bad_json" };
  }
}