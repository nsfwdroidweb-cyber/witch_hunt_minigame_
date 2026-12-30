import { describe, expect, it } from "vitest";
import { factionOf } from "@witch-hunt/shared";
import { MatchRoom, type MatchRoomAuth } from "./match-room.js";

type Sent = { playerId: string; raw: string };

function mockWs(send: (raw: string) => void) {
  return {
    readyState: 1,
    send,
  } as unknown as import("ws").default;
}

describe("MatchRoom night chat", () => {
  const auth: MatchRoomAuth = {
    joinSecret: "test-secret",
    allowLegacyQueryJoin: true,
  };

  it("witches whisper at night; +1 coven listens; pilgrims muted", () => {
    const room = new MatchRoom("n-chat", auth);
    const sent: Sent[] = [];

    const connect = (playerId: string) => {
      room.addConnection(
        playerId,
        mockWs((raw) => {
          sent.push({ playerId, raw });
        })
      );
      room.handleMessage(
        playerId,
        JSON.stringify({
          type: "join",
          matchId: "n-chat",
          playerToken: playerId,
          displayName: playerId,
        })
      );
    };

    for (let i = 0; i < 8; i++) connect(`p${i}`);

    const engine = room.engine;
    engine.state.phase = "night";
    engine.state.round = 1;
    for (const seat of engine.state.seats) {
      if (seat.seatIndex < 2) seat.roleId = "witch";
      else if (seat.seatIndex === 2) seat.roleId = "matriarch";
      else seat.roleId = "wayfarer";
      seat.alive = true;
    }

    const witchIds = engine.state.seats
      .filter((s) => s.playerId && s.alive && s.roleId === "witch")
      .map((s) => s.playerId!);
    expect(witchIds.length).toBe(2);

    const listenerSeat = engine.state.seats.find((s) => s.roleId === "matriarch");
    expect(listenerSeat?.playerId).toBeTruthy();

    const covenAudienceIds = engine.state.seats
      .filter(
        (s) =>
          s.playerId &&
          s.alive &&
          s.roleId &&
          factionOf(s.roleId) === "coven"
      )
      .map((s) => s.playerId!);
    expect(covenAudienceIds.length).toBe(3);

    const pilgrimSeat = engine.state.seats.find(
      (s) =>
        s.playerId &&
        s.alive &&
        s.roleId &&
        factionOf(s.roleId) !== "coven"
    );
    expect(pilgrimSeat?.playerId).toBeTruthy();

    sent.length = 0;
    room.handleMessage(
      pilgrimSeat!.playerId!,
      JSON.stringify({ type: "chat", text: "pilgrim try" })
    );
    const pilgrimErrors = sent
      .filter((s) => s.playerId === pilgrimSeat!.playerId)
      .map((s) => JSON.parse(s.raw) as { type: string; code?: string });
    expect(pilgrimErrors.some((m) => m.type === "error" && m.code === "night_chat_muted")).toBe(
      true
    );

    sent.length = 0;
    room.handleMessage(
      listenerSeat!.playerId!,
      JSON.stringify({ type: "chat", text: "adept try" })
    );
    const adeptErrors = sent
      .filter((s) => s.playerId === listenerSeat!.playerId)
      .map((s) => JSON.parse(s.raw) as { type: string; code?: string });
    expect(
      adeptErrors.some((m) => m.type === "error" && m.code === "night_coven_listen_only")
    ).toBe(true);

    sent.length = 0;
    room.handleMessage(
      witchIds[0]!,
      JSON.stringify({ type: "chat", text: "coven plan" })
    );

    const recipients = new Set(
      sent
        .filter((s) => {
          const m = JSON.parse(s.raw) as { type: string; text?: string };
          return m.type === "chat_line" && m.text === "coven plan";
        })
        .map((s) => s.playerId)
    );
    expect(recipients).toEqual(new Set(covenAudienceIds));
    expect(recipients.has(pilgrimSeat!.playerId!)).toBe(false);

    room.dispose();
  });
});