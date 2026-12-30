import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatLineMessage } from "@witch-hunt/shared";
import type { GlobalChatHistoryResponse, GlobalChatResponse } from "../../shared/api.js";
import { validateDisplayName } from "@witch-hunt/shared";

const POLL_MS = 3_000;

function mergeLines(prev: ChatLineMessage[], incoming: ChatLineMessage[]): ChatLineMessage[] {
  const byKey = new Map<string, ChatLineMessage>();
  for (const line of [...prev, ...incoming]) {
    byKey.set(`${line.atMs}:${line.senderName}:${line.text}`, line);
  }
  const merged = [...byKey.values()].sort((a, b) => a.atMs - b.atMs);
  if (merged.length > 80) return merged.slice(-80);
  return merged;
}

export function useGlobalChat(enabled: boolean, displayName: string) {
  const [lines, setLines] = useState<ChatLineMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await fetch("/api/global/chat");
      if (!res.ok) return;
      const body = (await res.json()) as GlobalChatHistoryResponse;
      if (body.type === "global_chat_history" && body.lines?.length) {
        setLines((prev) => mergeLines(prev, body.lines));
      }
    } catch {
      /* non-fatal poll */
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    pollRef.current = setInterval(() => void refresh(), POLL_MS);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [enabled, refresh]);

  const send = useCallback(
    async (text: string) => {
      if (!enabled) return false;
      const parsed = validateDisplayName(displayName.trim());
      if (!parsed.ok) {
        setError("Set a valid display name to chat globally.");
        return false;
      }
      setSending(true);
      setError(null);
      try {
        const res = await fetch("/api/global/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, displayName: parsed.name }),
        });
        const body = (await res.json()) as GlobalChatResponse;
        if (!body.ok) {
          setError(body.message ?? body.code);
          return false;
        }
        setLines((prev) => mergeLines(prev, [body.line]));
        void refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Send failed");
        return false;
      } finally {
        setSending(false);
      }
    },
    [displayName, enabled, refresh]
  );

  return { lines, error, sending, send, refresh };
}