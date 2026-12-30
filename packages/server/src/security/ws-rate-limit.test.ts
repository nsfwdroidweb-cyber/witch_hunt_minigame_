import { describe, expect, it } from "vitest";
import { PerConnectionRateLimit } from "./ws-rate-limit.js";

describe("PerConnectionRateLimit", () => {
  it("allows burst then rejects until window resets", () => {
    const limiter = new PerConnectionRateLimit(3, 60_000);
    expect(limiter.allow()).toBe(true);
    expect(limiter.allow()).toBe(true);
    expect(limiter.allow()).toBe(true);
    expect(limiter.allow()).toBe(false);
  });
});