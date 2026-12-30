import { describe, expect, it } from "vitest";
import { validateChatText } from "./chat-text.js";

describe("validateChatText", () => {
  it("rejects empty", () => {
    expect(validateChatText("  ").ok).toBe(false);
  });

  it("accepts normal lines", () => {
    const r = validateChatText("Anyone seen the Minister?");
    expect(r.ok).toBe(true);
  });

  it("rejects moderated content with leetspeak", () => {
    const r = validateChatText("you n1gg4");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("moderated");
  });
});