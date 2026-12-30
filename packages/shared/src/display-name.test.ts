import { describe, expect, it } from "vitest";
import { parseDisplayName } from "./display-name.js";

describe("parseDisplayName", () => {
  it("accepts trimmed names in range", () => {
    expect(parseDisplayName("  Sky  ")).toEqual({ ok: true, name: "Sky" });
    expect(parseDisplayName("ab")).toEqual({ ok: true, name: "ab" });
    expect(parseDisplayName("a".repeat(20))).toEqual({ ok: true, name: "a".repeat(20) });
  });

  it("rejects empty, short, long, control, and disallowed chars", () => {
    expect(parseDisplayName("").ok).toBe(false);
    expect(parseDisplayName("   ").ok).toBe(false);
    expect(parseDisplayName("a").ok).toBe(false);
    expect(parseDisplayName("a".repeat(21)).ok).toBe(false);
    expect(parseDisplayName("bad\nname").ok).toBe(false);
    expect(parseDisplayName("foo@bar").ok).toBe(false);
  });
});