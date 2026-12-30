import { describe, expect, it } from "vitest";
import { MatchRoom, type MatchRoomAuth } from "./match-room.js";

type Sent = { playerId: string; raw: string };

function mockWs(send: (raw: string) => void) {
  return {
    readyState: 1,
    send,
  } as unknown as import("ws").default;
}

describe("MatchRoom graveyard chat", () => {
  const auth: MatchRoomAuth = {
    joinSecret: "test-secret",
    allowLegacyQueryJoin: true,
  };

  it("routes living chat to living only and graveyard chat to dead only", () => {
    const room = new MatchRoom("g-chat", auth);
    const sent: Sent[] = [];

    const connect = (playerId: string) => {
      room.addConnection(
        playerId,
        mockWs((raw) => {
          sent.push({ playerId, raw });
        })
      );
      room.handleMessage(playerId, JSON.stringify({
        type: "join",
        matchId: "g-chat",
        playerToken: playerId,
        displayName: playerId,
      }));
    };

    for (let i = 0; i < 8; i++) connect(`p${i}`);
    sent.length = 0;

    const engine = room.engine;
    for (const id of ["p0", "p1"]) {
      const s = engine.state.seats.find((seat) => seat.playerId === id);
      if (s) s.alive = false;
    }

    room.handleMessage("p0", JSON.stringify({ type: "chat", text: "from ghost" }));
    room.handleMessage("p2", JSON.stringify({ type: "chat", text: "from living" }));

    const lines = sent
      .map((s) => JSON.parse(s.raw) as { type: string; channel?: string; text?: string })
      .filter((m) => m.type === "chat_line");

    const ghostLine = lines.find((l) => l.text === "from ghost");
    const liveLine = lines.find((l) => l.text === "from living");

    expect(ghostLine?.channel).toBe("graveyard");
    expect(liveLine?.channel).toBe("lobby");

    const ghostRecipients = new Set(
      sent
        .filter((s) => {
          const m = JSON.parse(s.raw) as { type: string; text?: string };
          return m.type === "chat_line" && m.text === "from ghost";
        })
        .map((s) => s.playerId)
    );
    const liveRecipients = new Set(
      sent
        .filter((s) => {
          const m = JSON.parse(s.raw) as { type: string; text?: string };
          return m.type === "chat_line" && m.text === "from living";
        })
        .map((s) => s.playerId)
    );

    expect(ghostRecipients).toEqual(new Set(["p0", "p1"]));
    expect(liveRecipients.has("p0")).toBe(false);
    expect(liveRecipients.has("p2")).toBe(true);
    expect(liveRecipients.has("p3")).toBe(true);

    room.dispose();
  });
});