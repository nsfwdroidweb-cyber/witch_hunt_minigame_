export const DISPLAY_NAME_MIN = 2;
export const DISPLAY_NAME_MAX = 20;

export type ParseDisplayNameError = "empty" | "too_short" | "too_long" | "invalid_chars";

export type ParseDisplayNameResult =
  | { ok: true; name: string }
  | { ok: false; code: ParseDisplayNameError };

/** Letters, digits, spaces, underscore, hyphen; no control chars. */
const DISPLAY_NAME_CHARSET = /^[a-zA-Z0-9 _-]+$/;

/** Trim, length 2–20, allowed charset. */
export function parseDisplayName(raw: unknown): ParseDisplayNameResult {
  if (typeof raw !== "string") {
    return { ok: false, code: "empty" };
  }
  const name = raw.trim();
  if (!name) return { ok: false, code: "empty" };
  if (name.length < DISPLAY_NAME_MIN) return { ok: false, code: "too_short" };
  if (name.length > DISPLAY_NAME_MAX) return { ok: false, code: "too_long" };
  if (/[\x00-\x1f\x7f]/.test(name)) return { ok: false, code: "invalid_chars" };
  if (!DISPLAY_NAME_CHARSET.test(name)) return { ok: false, code: "invalid_chars" };
  return { ok: true, name };
}