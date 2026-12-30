import type {
  ClientMessage,
  MatchTransport,
  MatchTransportError,
  MatchTransportListeners,
  MatchActionResult,
  PublicEnvelope,
  ServerMessage,
} from "@witch-hunt/shared";

export type WsUrlParams = {
  lobbyId: string;
  playerToken: string | null;
  playerId?: string;
  embedDev?: boolean;
  legacyMatchId?: string | null;
};

export type CreateWebSocketMatchTransportOptions = {
  resolveWsUrl: (params: WsUrlParams) => string;
};

/**
 * Droplet match-room transport: one WebSocket per lobby connection.
 * Universal chat stays on a separate socket in main.ts.
 */
export function createWebSocketMatchTransport(
  options: CreateWebSocketMatchTransportOptions
): MatchTransport & {
  getSocket(): WebSocket | undefined;
  sendPayload(msg: object): boolean;
} {
  let socket: WebSocket | undefined;
  let listeners: MatchTransportListeners = {};
  let joinOnOpen: {
    matchId: string;
    playerToken: string | null;
    displayName: string;
    playerId?: string;
  } | null = null;
  let urlParams: WsUrlParams | null = null;

  const dispatch = (msg: ServerMessage): void => {
    listeners.onServerMessage?.(msg);
    if (msg.type === "state_snapshot") {
      listeners.onPublicState?.(msg);
    } else if (msg.type === "private_state") {
      listeners.onPrivateState?.(msg);
    } else if (msg.type === "error") {
      listeners.onError?.({ code: msg.code, message: msg.message });
    }
  };

  const sendPayload = (msg: object): boolean => {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(msg));
    return true;
  };

  return {
    getSocket() {
      return socket;
    },
    sendPayload,
    setListeners(next) {
      listeners = next;
    },
    async joinLobby() {
      /* droplet joins via REST in main.ts before connectMatch */
    },
    subscribePublicState(_channelId, onState) {
      const prior = listeners.onPublicState;
      listeners.onPublicState = (state) => {
        prior?.(state);
        onState(state);
      };
      return () => {
        if (listeners.onPublicState === onState) {
          listeners.onPublicState = prior;
        }
      };
    },
    connectMatch(params) {
      joinOnOpen = params;
      if (!urlParams) {
        urlParams = {
          lobbyId: params.matchId,
          playerToken: params.playerToken,
          playerId: params.playerId,
        };
      } else {
        urlParams.lobbyId = params.matchId;
        urlParams.playerToken = params.playerToken;
        urlParams.playerId = params.playerId;
      }
      if (socket && socket.readyState !== WebSocket.CLOSED) {
        socket.close();
      }
      const url = options.resolveWsUrl(urlParams);
      socket = new WebSocket(url);
      socket.addEventListener("open", () => {
        if (!joinOnOpen) return;
        sendPayload({
          type: "join",
          matchId: joinOnOpen.matchId,
          playerToken: joinOnOpen.playerToken ?? joinOnOpen.playerId ?? "",
          displayName: joinOnOpen.displayName,
        });
      });
      socket.addEventListener("message", (ev) => {
        const msg = JSON.parse(ev.data as string) as ServerMessage;
        dispatch(msg);
      });
      socket.addEventListener("close", () => {
        listeners.onDisconnect?.();
      });
    },
    disconnect() {
      if (socket && socket.readyState !== WebSocket.CLOSED) {
        socket.close();
      }
      socket = undefined;
    },
    sendReady(): MatchActionResult {
      return sendPayload({ type: "ready" })
        ? { ok: true }
        : { ok: false, reason: "disconnected" };
    },
    sendClientMessage(msg: ClientMessage): MatchActionResult {
      return sendPayload(msg) ? { ok: true } : { ok: false, reason: "disconnected" };
    },
  };
}

export function publicFromServerMessage(msg: ServerMessage): PublicEnvelope | null {
  return msg.type === "state_snapshot" ? msg : null;
}

export function errorFromServerMessage(msg: ServerMessage): MatchTransportError | null {
  return msg.type === "error" ? { code: msg.code, message: msg.message } : null;
}