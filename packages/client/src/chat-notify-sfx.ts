/** In-match player chat — Messenger-style pop (not menu click). */

import { INGAME_CHAT_NOTIFY_VOLUME } from "./audio-volumes.js";

const CHAT_POP_SRC = "/audio/chat-pop.wav";

export function playIngameChatNotify(): void {
  const el = new Audio(CHAT_POP_SRC);
  el.volume = INGAME_CHAT_NOTIFY_VOLUME;
  void el.play().catch(() => {
    /* gesture or missing asset */
  });
}