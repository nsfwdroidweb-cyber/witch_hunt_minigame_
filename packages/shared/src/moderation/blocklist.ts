/** Shared v1 blocklist for display names and chat (slurs / harassment stems). */

export const BLOCKED_STEMS = [
  "nigger",
  "nigga",
  "faggot",
  "fag",
  "retard",
  "kike",
  "chink",
  "spic",
  "tranny",
  "rape",
  "hitler",
  "nazi",
] as const;

const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "!": "i",
};

/** Collapse spacing/punctuation and map common leetspeak before stem checks. */
export function normalizeForModeration(text: string): string {
  let s = text.toLowerCase();
  s = s.replace(/[\s_.-]+/g, "");
  let out = "";
  for (const ch of s) {
    out += LEET_MAP[ch] ?? ch;
  }
  return out.replace(/[^a-z0-9]/g, "");
}

export function containsBlockedStem(normalized: string): boolean {
  if (!normalized) return false;
  for (const stem of BLOCKED_STEMS) {
    if (normalized.includes(stem)) return true;
  }
  return false;
}

export function isModeratedText(text: string): boolean {
  return containsBlockedStem(normalizeForModeration(text));
}