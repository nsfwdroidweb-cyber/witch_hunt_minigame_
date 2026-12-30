import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { clientIp, readBoundedJsonBody, SlidingWindowRateLimiter } from "./http-security.js";

function mockReq(chunks: Buffer[]): IncomingMessage {
  return {
    [Symbol.asyncIterator]: async function* () {
      for (const c of chunks) yield c;
    },
  } as IncomingMessage;
}

describe("readBoundedJsonBody", () => {
  it("parses JSON within limit", async () => {
    const r = await readBoundedJsonBody(mockReq([Buffer.from('{"a":1}')]));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual({ a: 1 });
  });

  it("rejects oversized bodies", async () => {
    const r = await readBoundedJsonBody(mockReq([Buffer.alloc(65 * 1024)]), 64 * 1024);
    expect(r).toEqual({ ok: false, code: "body_too_large" });
  });
});

describe("clientIp", () => {
  it("uses X-Forwarded-For only from localhost proxy", () => {
    const remoteClient = {
      socket: { remoteAddress: "203.0.113.10" },
      headers: { "x-forwarded-for": "198.51.100.1" },
    } as unknown as IncomingMessage;
    expect(clientIp(remoteClient)).toBe("203.0.113.10");

    const proxied = {
      socket: { remoteAddress: "127.0.0.1" },
      headers: { "x-forwarded-for": "198.51.100.1, 127.0.0.1" },
    } as unknown as IncomingMessage;
    expect(clientIp(proxied)).toBe("198.51.100.1");
  });
});

describe("SlidingWindowRateLimiter", () => {
  it("caps requests per window", () => {
    const limiter = new SlidingWindowRateLimiter(2, 60_000);
    expect(limiter.allow("1.2.3.4")).toBe(true);
    expect(limiter.allow("1.2.3.4")).toBe(true);
    expect(limiter.allow("1.2.3.4")).toBe(false);
  });
});