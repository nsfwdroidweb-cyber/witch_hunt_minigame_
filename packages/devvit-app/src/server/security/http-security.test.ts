import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { readBoundedJsonFromRequest } from "./bounded-json.js";
import { MAX_JSON_BODY_BYTES, MAX_WS_MESSAGE_BYTES, wsPayloadTooLarge } from "./http-limits.js";
import { SlidingWindowRateLimiter } from "./sliding-window.js";

describe("readBoundedJsonFromRequest", () => {
  it("parses JSON within limit", async () => {
    const app = new Hono();
    let result: Awaited<ReturnType<typeof readBoundedJsonFromRequest>> | undefined;
    app.post("/", async (c) => {
      result = await readBoundedJsonFromRequest(c);
      return c.text("ok");
    });
    await app.request("/", {
      method: "POST",
      body: '{"a":1}',
      headers: { "Content-Type": "application/json" },
    });
    expect(result?.ok).toBe(true);
    if (result?.ok) expect(result.value).toEqual({ a: 1 });
  });

  it("rejects oversized bodies", async () => {
    const app = new Hono();
    let result: Awaited<ReturnType<typeof readBoundedJsonFromRequest>> | undefined;
    app.post("/", async (c) => {
      result = await readBoundedJsonFromRequest(c, MAX_JSON_BODY_BYTES);
      return c.text("ok");
    });
    await app.request("/", {
      method: "POST",
      body: "x".repeat(MAX_JSON_BODY_BYTES + 1),
    });
    expect(result).toEqual({ ok: false, code: "body_too_large" });
  });
});

describe("SlidingWindowRateLimiter", () => {
  it("caps requests per window", () => {
    const limiter = new SlidingWindowRateLimiter(2, 60_000);
    expect(limiter.allow("user-1")).toBe(true);
    expect(limiter.allow("user-1")).toBe(true);
    expect(limiter.allow("user-1")).toBe(false);
  });
});

describe("wsPayloadTooLarge", () => {
  it("matches WS frame cap", () => {
    const under = "a".repeat(MAX_WS_MESSAGE_BYTES);
    expect(wsPayloadTooLarge(under)).toBe(false);
    expect(wsPayloadTooLarge(`${under}x`)).toBe(true);
  });
});