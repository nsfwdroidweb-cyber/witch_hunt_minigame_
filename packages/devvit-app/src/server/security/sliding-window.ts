type Bucket = { count: number; resetAtMs: number };

/** In-memory sliding window (tests + local fallback). */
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