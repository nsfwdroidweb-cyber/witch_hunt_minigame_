import { describe, expect, it } from "vitest";
import {
  isModeratedDisplayName,
  normalizeForModeration,
  validateDisplayName,
} from "./display-name.js";

describe("validateDisplayName", () => {
  it("accepts benign names", () => {
    expect(validateDisplayName("Sky")).toEqual({ ok: true, name: "Sky" });
    expect(validateDisplayName("x".repeat(20))).toEqual({ ok: true, name: "x".repeat(20) });
  });

  it("rejects length and charset", () => {
    expect(validateDisplayName("a").ok).toBe(false);
    expect(validateDisplayName("x".repeat(21)).ok).toBe(false);
    expect(validateDisplayName("bad!name").ok).toBe(false);
  });

  it("rejects moderated slurs including leetspeak variants", () => {
    expect(validateDisplayName("n1gg3r").ok).toBe(false);
    const mod = validateDisplayName("NiGgEr");
    expect(mod.ok).toBe(false);
    if (!mod.ok) expect(mod.code).toBe("moderated");
  });
});

describe("normalizeForModeration", () => {
  it("strips separators and maps leet digits", () => {
    expect(normalizeForModeration("N1gg3r")).toBe("nigger");
    expect(isModeratedDisplayName("r.a.p.e")).toBe(true);
  });
});