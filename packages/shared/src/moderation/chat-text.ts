import { isModeratedText } from "./blocklist.js";

export const CHAT_MESSAGE_MAX = 500;

export type ChatTextErrorCode = "empty" | "too_long" | "moderated";

export type ValidateChatTextResult =
  | { ok: true; text: string }
  | { ok: false; code: ChatTextErrorCode };

/** Trim, cap length, v1 profanity / harassment blocklist (in-match + universal chat). */
export function validateChatText(raw: unknown): ValidateChatTextResult {
  if (typeof raw !== "string") {
    return { ok: false, code: "empty" };
  }
  const text = raw.trim();
  if (!text) return { ok: false, code: "empty" };
  if (text.length > CHAT_MESSAGE_MAX) return { ok: false, code: "too_long" };
  if (isModeratedText(text)) return { ok: false, code: "moderated" };
  return { ok: true, text };
}