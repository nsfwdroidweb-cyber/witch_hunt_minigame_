import { useEffect, useMemo, useRef } from "react";
import type { ChatLineMessage, PrivateEnvelope, PublicEnvelope } from "@witch-hunt/shared";
import { shouldShowCantorLine } from "../match/cantor.js";
import { buildChatStatus } from "../match/chat-status.js";
import { playIngameChatNotify } from "../match-audio.js";

type MatchChatPanelProps = {
  publicState: PublicEnvelope | null;
  privateState: PrivateEnvelope | null;
  chatLines: ChatLineMessage[];
  chatDraft: string;
  onChatDraftChange: (value: string) => void;
  onSendChat: (text: string) => void;
  onLeave: () => void;
};

type LogEntry =
  | { key: string; kind: "status-round"; text: string }
  | { key: string; kind: "status-role"; text: string; toneClass?: string | null }
  | { key: string; kind: "journal"; text: string }
  | { key: string; kind: "sanctum"; text: string }
  | { key: string; kind: "player"; senderName: string; text: string };

export function MatchChatPanel({
  publicState,
  privateState,
  chatLines,
  chatDraft,
  onChatDraftChange,
  onSendChat,
  onLeave,
}: MatchChatPanelProps) {
  const logRef = useRef<HTMLUListElement>(null);
  const prevChatLen = useRef(0);

  const status = useMemo(
    () => buildChatStatus(publicState, privateState),
    [publicState, privateState]
  );

  const entries = useMemo((): LogEntry[] => {
    const out: LogEntry[] = [];
    if (status.roundLine) {
      out.push({ key: "status-round", kind: "status-round", text: status.roundLine });
    }
    if (status.rolePlain) {
      out.push({
        key: "status-role",
        kind: "status-role",
        text: status.rolePlain,
        toneClass: status.roleToneClass,
      });
    }
    for (let i = 0; i < (privateState?.playerJournal?.length ?? 0); i++) {
      const line = privateState!.playerJournal[i]!;
      out.push({ key: `j-${i}`, kind: "journal", text: line });
    }
    const cantor = publicState?.cantorLog ?? [];
    let ci = 0;
    for (const line of cantor) {
      if (!shouldShowCantorLine(line)) continue;
      out.push({ key: `c-${ci++}`, kind: "sanctum", text: line.trim() });
    }
    for (const line of chatLines) {
      out.push({
        key: `${line.atMs}-${line.senderName}-${line.text.slice(0, 12)}`,
        kind: "player",
        senderName: line.senderName,
        text: line.text,
      });
    }
    return out;
  }, [status, privateState, publicState, chatLines]);

  useEffect(() => {
    if (chatLines.length > prevChatLen.current) {
      playIngameChatNotify();
    }
    prevChatLen.current = chatLines.length;
  }, [chatLines.length]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length]);

  return (
    <div className="devvit-chat match-chat-stack">
      <ul ref={logRef} className="devvit-chat-log chat-scroll pixel-text" aria-live="polite">
        {entries.map((e) => {
          if (e.kind === "status-round") {
            return (
              <li key={e.key} className="chat-line chat-line--status">
                {e.text}
              </li>
            );
          }
          if (e.kind === "status-role") {
            return (
              <li key={e.key} className="chat-line chat-line--status">
                {e.toneClass ? (
                  <>
                    Your role is <span className={e.toneClass}>{e.text}</span>
                  </>
                ) : (
                  e.text
                )}
              </li>
            );
          }
          if (e.kind === "journal") {
            return (
              <li key={e.key} className="chat-line chat-line--journal">
                {e.text}
              </li>
            );
          }
          if (e.kind === "sanctum") {
            return (
              <li key={e.key} className="chat-line chat-line--sanctum">
                {e.text}
              </li>
            );
          }
          return (
            <li key={e.key} className="chat-line chat-line--player">
              <strong>{e.senderName}</strong>: {e.text}
            </li>
          );
        })}
      </ul>
      <form
        className="devvit-chat-compose"
        onSubmit={(ev) => {
          ev.preventDefault();
          const text = chatDraft.trim();
          if (!text) return;
          onChatDraftChange("");
          onSendChat(text);
        }}
      >
        <input
          className="display-name devvit-chat-input"
          value={chatDraft}
          maxLength={240}
          placeholder="Whisper to the circle…"
          onChange={(ev) => onChatDraftChange(ev.target.value)}
        />
        <button type="submit" className="kit-btn">
          Send
        </button>
      </form>
      <button type="button" className="kit-btn devvit-leave-btn" onClick={onLeave}>
        Leave circle
      </button>
    </div>
  );
}