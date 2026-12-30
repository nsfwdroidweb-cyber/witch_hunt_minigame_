import { realtime } from "@devvit/web/server";
import type { ChatLineMessage } from "@witch-hunt/shared";
import { factionOf, MatchEngine, validateChatText } from "@witch-hunt/shared";
import { appendStoredChatLine, readStoredChatLines } from "./match-chat-store.js";

function seatIsLivingCoven(
  seat: MatchEngine["state"]["seats"][0] | undefined
): boolean {
  return Boolean(seat?.alive && seat.roleId && factionOf(seat.roleId) === "coven");
}

function seatCanSendWitchNightChat(
  seat: MatchEngine["state"]["seats"][0] | undefined
): boolean {
  return Boolean(seat?.alive && seat.roleId === "witch");
}

export function buildMatchChatLine(
  engine: MatchEngine,
  fromUserId: string,
  text: string
): { ok: true; line: ChatLineMessage } | { ok: false; code: string; message: string } {
  const seat = engine.state.seats.find((s) => s.playerId === fromUserId);
  if (!seat?.playerId) {
    return { ok: false, code: "not_seated", message: "Not in this match" };
  }

  const senderAlive = seat.alive;
  const phase = engine.state.phase;
  const senderCoven = seatIsLivingCoven(seat);

  if (phase === "night" && senderAlive) {
    if (!seatCanSendWitchNightChat(seat)) {
      if (senderCoven) {
        return {
          ok: false,
          code: "night_coven_listen_only",
          message: "Only the Witches may whisper — you can read their messages.",
        };
      }
      return {
        ok: false,
        code: "night_chat_muted",
        message: "The sanctum is silent — bow your heads.",
      };
    }
  }

  const senderName =
    seat.displayName?.trim() || fromUserId.slice(0, 12) || "Pilgrim";
  const channel = !senderAlive
    ? ("graveyard" as const)
    : phase === "night" && seatCanSendWitchNightChat(seat)
      ? ("coven" as const)
      : ("lobby" as const);

  const line: ChatLineMessage = {
    type: "chat_line",
    channel,
    lobbyId: engine.state.matchId,
    senderName,
    text,
    atMs: Date.now(),
  };
  return { ok: true, line };
}

export function chatLineVisibleToRecipient(
  engine: MatchEngine,
  fromUserId: string,
  recipientUserId: string,
  line: ChatLineMessage
): boolean {
  const senderSeat = engine.state.seats.find((s) => s.playerId === fromUserId);
  const recipient = engine.state.seats.find((s) => s.playerId === recipientUserId);
  if (!recipient?.playerId) return false;

  const senderAlive = senderSeat?.alive ?? false;
  const phase = engine.state.phase;

  if (!senderAlive) {
    return !recipient.alive;
  }
  if (phase === "night") {
    return seatIsLivingCoven(recipient);
  }
  return recipient.alive;
}

export async function postMatchChat(
  postId: string,
  engine: MatchEngine,
  fromUserId: string,
  rawText: string
): Promise<
  { ok: true; line: ChatLineMessage } | { ok: false; code: string; message: string }
> {
  const parsed = validateChatText(rawText);
  if (!parsed.ok) {
    return {
      ok: false,
      code: parsed.code === "moderated" ? "moderated_chat" : "invalid_chat",
      message:
        parsed.code === "moderated"
          ? "Message blocked by sanctum moderation."
          : "Message is empty or too long.",
    };
  }

  const built = buildMatchChatLine(engine, fromUserId, parsed.text);
  if (!built.ok) return built;

  await appendStoredChatLine(postId, fromUserId, built.line);
  await realtime.send(postId, built.line);
  return built;
}

export async function readMatchChatForUser(
  postId: string,
  engine: MatchEngine,
  userId: string,
  limit = 50
): Promise<ChatLineMessage[]> {
  const stored = await readStoredChatLines(postId, limit * 3);
  return stored
    .filter((row) => chatLineVisibleToRecipient(engine, row.fromUserId, userId, row))
    .slice(-limit)
    .map(({ fromUserId: _u, ...line }) => line);
}