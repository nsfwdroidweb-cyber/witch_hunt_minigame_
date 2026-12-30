import { useRef, useEffect } from "react";
import type { ChatLineMessage } from "@witch-hunt/shared";

type GlobalChatPanelProps = {
  lines: ChatLineMessage[];
  draft: string;
  error: string | null;
  disabled: boolean;
  onDraftChange: (value: string) => void;
  onSend: () => void;
};

export function GlobalChatPanel({
  lines,
  draft,
  error,
  disabled,
  onDraftChange,
  onSend,
}: GlobalChatPanelProps) {
  const logRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines.length]);

  return (
    <section className="devvit-global-chat" aria-label="Global chat">
      <h2 className="devvit-global-chat-title pixel-text">Global chat</h2>
      <p className="muted devvit-global-chat-hint">
        Same room as witchhunt.duckdns.org — bridged through Devvit server.
      </p>
      {error && <p className="muted devvit-global-chat-error">{error}</p>}
      <ul ref={logRef} className="devvit-chat-log chat-scroll pixel-text">
        {lines.map((line) => (
          <li
            key={`${line.atMs}-${line.senderName}-${line.text.slice(0, 16)}`}
            className="chat-line chat-line--player"
          >
            <strong>{line.senderName}</strong>: {line.text}
          </li>
        ))}
      </ul>
      <form
        className="devvit-chat-compose"
        onSubmit={(ev) => {
          ev.preventDefault();
          onSend();
        }}
      >
        <input
          className="display-name devvit-chat-input"
          value={draft}
          maxLength={240}
          disabled={disabled}
          placeholder={disabled ? "Set a name to chat…" : "Global chat…"}
          onChange={(ev) => onDraftChange(ev.target.value)}
        />
        <button type="submit" className="kit-btn" disabled={disabled}>
          Send
        </button>
      </form>
    </section>
  );
}