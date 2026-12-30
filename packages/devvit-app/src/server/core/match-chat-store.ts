import { redis } from "@devvit/web/server";
import type { ChatLineMessage } from "@witch-hunt/shared";

const CHAT_MAX = 80;

export type StoredChatLine = ChatLineMessage & { fromUserId: string };

function chatKey(postId: string): string {
  return `wh:chat:${postId}`;
}

export async function appendStoredChatLine(
  postId: string,
  fromUserId: string,
  line: ChatLineMessage
): Promise<void> {
  const stored: StoredChatLine = { ...line, fromUserId };
  const key = chatKey(postId);
  const raw = await redis.get(key);
  let lines: StoredChatLine[] = [];
  if (raw) {
    try {
      lines = JSON.parse(raw) as StoredChatLine[];
      if (!Array.isArray(lines)) lines = [];
    } catch {
      lines = [];
    }
  }
  lines.push(stored);
  if (lines.length > CHAT_MAX) {
    lines = lines.slice(-CHAT_MAX);
  }
  await redis.set(key, JSON.stringify(lines));
}

export async function readStoredChatLines(
  postId: string,
  limit = 50
): Promise<StoredChatLine[]> {
  const raw = await redis.get(chatKey(postId));
  if (!raw) return [];
  try {
    const lines = JSON.parse(raw) as StoredChatLine[];
    if (!Array.isArray(lines)) return [];
    return lines.slice(-limit);
  } catch {
    return [];
  }
}