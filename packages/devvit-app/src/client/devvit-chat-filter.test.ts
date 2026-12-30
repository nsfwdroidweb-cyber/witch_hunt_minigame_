import { describe, expect, it } from "vitest";
import type { ChatLineMessage } from "@witch-hunt/shared";
import { devvitStateToPublicEnvelope, emptyMatchClientView } from "@witch-hunt/shared";
import { devvitChatVisibleInView } from "./devvit-chat-filter.js";

function lobbyLine(text: string): ChatLineMessage {
  return {
    type: "chat_line",
    channel: "lobby",
    lobbyId: "post-1",
    senderName: "Ada",
    text,
    atMs: 1,
  };
}

describe("devvitChatVisibleInView", () => {
  it("shows lobby channel chat in lobby phase (pre-seal)", () => {
    const view = {
      ...emptyMatchClientView(),
      public: devvitStateToPublicEnvelope({
        type: "match_state",
        postId: "post-1",
        matchId: null,
        phase: "lobby",
        seatsFilled: 2,
        seatsMax: 8,
        seats: [],
      }),
    };
    expect(devvitChatVisibleInView(lobbyLine("hello"), view)).toBe(true);
  });

  it("shows lobby channel chat when public snapshot is not loaded yet", () => {
    const view = emptyMatchClientView();
    expect(devvitChatVisibleInView(lobbyLine("hello"), view)).toBe(true);
  });
});