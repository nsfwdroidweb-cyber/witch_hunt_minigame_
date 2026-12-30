/**
 * Reddit Devvit match I/O — realtime fan-out with HTTP fallback.
 * Droplet client uses WebSocket via @witch-hunt/shared MatchTransport in packages/client.
 */

import { connectRealtime } from "@devvit/web/client";
import type {
  ChatLineMessage,
  MatchActionResult,
  MatchTransport,
  MatchTransportListeners,
} from "@witch-hunt/shared";
import {
  devvitPrivateToEnvelope,
  devvitStateToPublicEnvelope,
  type DevvitMatchPrivateSnapshot,
  type DevvitMatchStateSnapshot,
} from "@witch-hunt/shared";
import type { ClientMessage } from "@witch-hunt/shared";
import type {
  InitResponse,
  JoinLobbyResponse,
  MatchActionResponse,
  MatchChatHistoryResponse,
  MatchChatResponse,
  MatchProfileResponse,
  MatchStateResponse,
} from "../../shared/api.js";

async function readJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message ?? `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

function toDevvitSnapshot(state: MatchStateResponse): DevvitMatchStateSnapshot {
  return state as DevvitMatchStateSnapshot;
}

export function createDevvitMatchTransport(): MatchTransport & {
  init(): Promise<InitResponse>;
  fetchChatHistory(): Promise<ChatLineMessage[]>;
} {
  let cachedInit: InitResponse | null = null;
  let listeners: MatchTransportListeners = {};

  return {
    setListeners(next) {
      listeners = next;
    },
    async fetchChatHistory() {
      const res = await readJson<MatchChatHistoryResponse>(await fetch("/api/match/chat"));
      return res.lines;
    },
    async init() {
      if (cachedInit) return cachedInit;
      const init = await readJson<InitResponse>(await fetch("/api/init"));
      cachedInit = init;
      return init;
    },
    async initSession() {
      const init = await this.init();
      return {
        matchId: init.postId,
        postId: init.postId,
        displayName: init.displayName,
        seatsFilled: init.seatsFilled,
        seatsMax: init.seatsMax,
      };
    },
    async joinLobby(displayName: string) {
      await readJson<JoinLobbyResponse>(
        await fetch("/api/lobby/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ displayName }),
        })
      );
    },
    async fetchPublicState() {
      const state = await readJson<MatchStateResponse>(await fetch("/api/match/state"));
      return devvitStateToPublicEnvelope(toDevvitSnapshot(state));
    },
    async fetchPrivateState() {
      try {
        const priv = await readJson<DevvitMatchPrivateSnapshot>(
          await fetch("/api/match/private")
        );
        return devvitPrivateToEnvelope(priv);
      } catch {
        return null;
      }
    },
    subscribePublicState(postId, onState) {
      const connection = connectRealtime<MatchStateResponse | ChatLineMessage>({
        channel: postId,
        onMessage: (msg) => {
          if (!msg || typeof msg !== "object" || !("type" in msg)) return;
          if (msg.type === "match_state") {
            onState(devvitStateToPublicEnvelope(toDevvitSnapshot(msg)));
            return;
          }
          if (msg.type === "chat_line") {
            listeners.onServerMessage?.(msg);
          }
        },
      });
      return () => {
        void connection.disconnect();
      };
    },
    async sendReady(): Promise<MatchActionResult> {
      try {
        await readJson(await fetch("/api/match/ready", { method: "POST" }));
        return { ok: true };
      } catch {
        return { ok: false, reason: "disconnected" };
      }
    },
    async sendClientMessage(msg: ClientMessage): Promise<MatchActionResult> {
      if (msg.type === "ready") {
        return this.sendReady();
      }
      if (msg.type === "join") {
        return { ok: false, reason: "not_supported" };
      }
      if (msg.type === "chat") {
        try {
          const res = await readJson<MatchChatResponse>(
            await fetch("/api/match/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: msg.text }),
            })
          );
          if (!res.ok) {
            return {
              ok: false,
              reason: "rejected",
              code: res.code,
              message: res.message,
            };
          }
          return { ok: true };
        } catch (e) {
          return {
            ok: false,
            reason: "disconnected",
            message: e instanceof Error ? e.message : "request failed",
          };
        }
      }
      if (msg.type === "leave_match") {
        try {
          await readJson(await fetch("/api/match/leave", { method: "POST" }));
          return { ok: true };
        } catch {
          return { ok: false, reason: "disconnected" };
        }
      }
      if (msg.type === "profile_update") {
        try {
          const res = await readJson<MatchProfileResponse>(
            await fetch("/api/match/profile", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ displayName: msg.displayName }),
            })
          );
          if (!res.ok) {
            return {
              ok: false,
              reason: "rejected",
              code: res.code,
              message: res.message,
            };
          }
          return { ok: true };
        } catch (e) {
          return {
            ok: false,
            reason: "disconnected",
            message: e instanceof Error ? e.message : "request failed",
          };
        }
      }
      try {
        const res = await readJson<MatchActionResponse>(
          await fetch("/api/match/action", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: msg }),
          })
        );
        if (!res.ok) {
          return {
            ok: false,
            reason: "rejected",
            code: res.code,
            message: res.message,
          };
        }
        return { ok: true };
      } catch (e) {
        return {
          ok: false,
          reason: "disconnected",
          message: e instanceof Error ? e.message : "request failed",
        };
      }
    },
  };
}