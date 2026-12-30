import { describe, expect, it } from "vitest";
import { MatchEngine, LOBBY_SIZE } from "@witch-hunt/shared";
import { chatLineVisibleToRecipient } from "./match-chat.js";

function seatedEngine(): { engine: MatchEngine; ids: string[] } {
  const engine = new MatchEngine("c", { instantTimers: true });
  const ids: string[] = [];
  for (let i = 0; i < LOBBY_SIZE; i++) {
    const id = `u${i}`;
    engine.join(id, `P${i}`);
    ids.push(id);
  }
  engine.forceDeal(() => 0.37);
  return { engine, ids };
}

describe("chatLineVisibleToRecipient", () => {
  it("hides living chat from dead players on graveyard channel", () => {
    const { engine, ids } = seatedEngine();
    const deadId = ids[0]!;
    const livingId = ids[1]!;
    const deadSeat = engine.seatByPlayer(deadId)!;
    deadSeat.alive = false;

    const line = {
      type: "chat_line" as const,
      channel: "graveyard" as const,
      senderName: "Ghost",
      text: "hi",
      atMs: 1,
    };
    expect(chatLineVisibleToRecipient(engine, deadId, livingId, line)).toBe(false);
    expect(chatLineVisibleToRecipient(engine, deadId, deadId, line)).toBe(true);
  });
});