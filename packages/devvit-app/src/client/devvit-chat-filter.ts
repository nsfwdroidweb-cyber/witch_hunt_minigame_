import type { ChatLineMessage, MatchClientView } from "@witch-hunt/shared";

/** Client-side filter for realtime chat_line (matches server rules at a high level). */
export function devvitChatVisibleInView(
  line: ChatLineMessage,
  view: MatchClientView
): boolean {
  const priv = view.private;
  const pub = view.public;

  if (line.channel === "graveyard") {
    return Boolean(priv && !priv.alive);
  }
  if (line.channel === "coven") {
    return pub?.phase === "night" && priv?.faction === "coven";
  }
  if (!pub || pub.phase === "lobby") {
    return true;
  }
  if (pub.phase === "night") {
    return priv?.faction === "coven";
  }
  return Boolean(priv?.alive ?? true);
}