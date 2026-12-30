/** Per-WebSocket message flood limit (not shared across tabs). */
export const WS_RATE_MAX_MESSAGES = 35;
export const WS_RATE_WINDOW_MS = 10_000;

export class PerConnectionRateLimit {
  private count = 0;
  private resetAtMs = 0;

  constructor(
    private maxMessages = WS_RATE_MAX_MESSAGES,
    private windowMs = WS_RATE_WINDOW_MS
  ) {}

  allow(): boolean {
    const now = Date.now();
    if (now >= this.resetAtMs) {
      this.count = 1;
      this.resetAtMs = now + this.windowMs;
      return true;
    }
    if (this.count >= this.maxMessages) return false;
    this.count += 1;
    return true;
  }
}