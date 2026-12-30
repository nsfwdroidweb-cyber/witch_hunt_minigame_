import type { ChatLineMessage } from "@witch-hunt/shared";
import { validateChatText } from "@witch-hunt/shared";
import { loadMatchEngine } from "./engine-store.js";
import { findLobbySeatForUser } from "./lobby-store.js";
import { getEngineWithTimerAdvance } from "./match-authority.js";
import { postMatchChat, readMatchChatForUser } from "./match-chat.js";
import { appendStoredChatLine, readStoredChatLines } from "./match-chat-store.js";
import { realtime } from "@devvit/web/server";

export async function handlePostChat(
  postId: string,
  userId: string,
  rawText: string
): Promise<
  { ok: true; line: ChatLineMessage } | { ok: false; code: string; message: string }
> {
  const engine = await loadMatchEngine(postId);
  if (engine) {
    return postMatchChat(postId, engine, userId, rawText);
  }

  const seat = await findLobbySeatForUser(postId, userId);
  if (!seat) {
    return { ok: false, code: "not_seated", message: "Take a seat before chatting" };
  }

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

  const line: ChatLineMessage = {
    type: "chat_line",
    channel: "lobby",
    lobbyId: postId,
    senderName: seat.displayName,
    text: parsed.text,
    atMs: Date.now(),
  };
  await appendStoredChatLine(postId, userId, line);
  await realtime.send(postId, line);
  return { ok: true, line };
}

export async function handleReadChat(
  postId: string,
  userId: string
): Promise<ChatLineMessage[]> {
  const engine = await getEngineWithTimerAdvance(postId);
  if (engine) {
    return readMatchChatForUser(postId, engine, userId);
  }

  const seat = await findLobbySeatForUser(postId, userId);
  if (!seat) return [];

  const stored = await readStoredChatLines(postId, 60);
  return stored
    .filter((row) => row.channel === "lobby")
    .map(({ fromUserId: _id, ...line }) => line);
}