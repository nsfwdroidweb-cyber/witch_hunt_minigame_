const SUPPRESSED_CANTOR_LINES = new Set(
  ["Speak your conscience.", "Speak your conscience"].map((s) => s.toLowerCase())
);

export function shouldShowCantorLine(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (SUPPRESSED_CANTOR_LINES.has(t.toLowerCase())) return false;
  return true;
}