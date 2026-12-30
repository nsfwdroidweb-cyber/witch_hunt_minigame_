import type WebSocket from "ws";
import {
  validateDisplayName,
  validateChatText,
  type ChatLineMessage,
  type ClientMessage,
  type ServerMessage,
} from "@witch-hunt/shared";
import { PerConnectionRateLimit } from "../security/ws-rate-limit.js";

const HISTORY_CAP = 80;
const UNIVERSAL_WS_RATE_MAX = 25;

type UniversalPeer = {
  ws: WebSocket;
  playerId: string;
  displayName: string;
  canSendChat: boolean;
  msgRate: PerConnectionRateLimit;
};

/**
 * App-wide lobby browser / intro chat — all sessions on this worker share one room.
 * Connect: GET /ws?channel=universal&sessionToken=&displayName=
 */
export class UniversalChatHub {
  private peers = new Map<string, UniversalPeer>();
  private history: ChatLineMessage[] = [];

  addConnection(
    playerId: string,
    displayName: string,
    ws: WebSocket,
    canSendChat: boolean
  ): void {
    const prev = this.peers.get(playerId);
    if (prev && prev.ws !== ws && prev.ws.readyState === prev.ws.OPEN) {
      prev.ws.close(4000, "connection_replaced");
    }
    const peer: UniversalPeer = {
      ws,
      playerId,
      displayName,
      canSendChat,
      msgRate: new PerConnectionRateLimit(UNIVERSAL_WS_RATE_MAX),
    };
    this.peers.set(playerId, peer);
    for (const line of this.history) {
      ws.send(JSON.stringify(line));
    }
    ws.on("message", (data) => {
      this.onMessage(playerId, data.toString());
    });
    ws.on("close", () => {
      this.peers.delete(playerId);
    });
  }

  private onMessage(playerId: string, raw: string): void {
    if (raw.length > 16 * 1024) return;
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw) as ClientMessage;
    } catch {
      return;
    }
    const peer = this.peers.get(playerId);
    if (!peer) return;

    if (!peer.msgRate.allow()) {
      const err: ServerMessage = {
        type: "error",
        code: "rate_limited",
        message: "Slow down",
      };
      if (peer.ws.readyState === peer.ws.OPEN) {
        peer.ws.send(JSON.stringify(err));
      }
      return;
    }

    if (msg.type === "profile_update") {
      const parsed = validateDisplayName(msg.displayName);
      if (!parsed.ok) {
        const err: ServerMessage = {
          type: "error",
          code: "invalid_display_name",
          message: parsed.code,
        };
        if (peer.ws.readyState === peer.ws.OPEN) {
          peer.ws.send(JSON.stringify(err));
        }
        return;
      }
      peer.displayName = parsed.name;
      peer.canSendChat = true;
      return;
    }

    if (msg.type !== "chat" || typeof msg.text !== "string") return;
    const sent = this.postChatFromSender(peer.displayName, peer.canSendChat, msg.text);
    if (!sent.ok) {
      const err: ServerMessage = {
        type: "error",
        code: sent.code,
        message: sent.message,
      };
      if (peer.ws.readyState === peer.ws.OPEN) {
        peer.ws.send(JSON.stringify(err));
      }
      return;
    }
  }

  /** HTTP / Devvit proxy — same rules as WebSocket `chat`. */
  postChatFromSender(
    displayName: string,
    canSendChat: boolean,
    rawText: string
  ):
    | { ok: true; line: ChatLineMessage }
    | { ok: false; code: string; message: string } {
    if (!canSendChat || !displayName) {
      return {
        ok: false,
        code: "display_name_required",
        message: "Set a valid display name to chat",
      };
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
      channel: "universal",
      senderName: displayName,
      text: parsed.text,
      atMs: Date.now(),
    };
    this.history.push(line);
    if (this.history.length > HISTORY_CAP) {
      this.history.shift();
    }
    this.broadcast(line);
    return { ok: true, line };
  }

  readHistory(): ChatLineMessage[] {
    return [...this.history];
  }

  private broadcast(line: ChatLineMessage): void {
    const payload = JSON.stringify(line);
    for (const p of this.peers.values()) {
      if (p.ws.readyState === p.ws.OPEN) {
        p.ws.send(payload);
      }
    }
  }

  /** HTTP profile route + reconnect parity — keep universal chat sender label in sync */
  updateDisplayName(playerId: string, displayName: string, canSendChat: boolean): boolean {
    const peer = this.peers.get(playerId);
    if (!peer) return false;
    peer.displayName = displayName;
    peer.canSendChat = canSendChat;
    return true;
  }

  /** Test / diagnostics */
  peerCount(): number {
    return this.peers.size;
  }
}