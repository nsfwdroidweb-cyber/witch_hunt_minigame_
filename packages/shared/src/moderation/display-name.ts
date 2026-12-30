import { parseDisplayName, type ParseDisplayNameError } from "../display-name.js";
import { isModeratedText, normalizeForModeration } from "./blocklist.js";

export type DisplayNameErrorCode = ParseDisplayNameError | "moderated";

export type ValidateDisplayNameResult =
  | { ok: true; name: string }
  | { ok: false; code: DisplayNameErrorCode };

export { normalizeForModeration };

export function isModeratedDisplayName(name: string): boolean {
  return isModeratedText(name);
}

/** Trim, length, charset, and v1 harassment blocklist. */
export function validateDisplayName(raw: unknown): ValidateDisplayNameResult {
  const parsed = parseDisplayName(raw);
  if (!parsed.ok) return parsed;
  if (isModeratedDisplayName(parsed.name)) {
    return { ok: false, code: "moderated" };
  }
  return { ok: true, name: parsed.name };
}