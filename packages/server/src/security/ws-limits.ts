/** Max WebSocket JSON frame size (match + universal chat). */
export const MAX_WS_MESSAGE_BYTES = 16 * 1024;

export function wsMessageTooLarge(raw: string | Buffer): boolean {
  const len = typeof raw === "string" ? Buffer.byteLength(raw, "utf8") : raw.length;
  return len > MAX_WS_MESSAGE_BYTES;
}