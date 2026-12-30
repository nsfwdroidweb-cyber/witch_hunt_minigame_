import type {
  ClientMessage,
  PrivateEnvelope,
  PublicEnvelope,
  ServerMessage,
} from "../protocol.js";

/** Normalized match view both transports produce for UI layers. */
export type MatchClientView = {
  public: PublicEnvelope | null;
  private: PrivateEnvelope | null;
};

export type MatchTransportError = { code: string; message: string };

export type MatchTransportListeners = {
  onPublicState?: (state: PublicEnvelope) => void;
  onPrivateState?: (state: PrivateEnvelope) => void;
  onServerMessage?: (msg: ServerMessage) => void;
  onError?: (err: MatchTransportError) => void;
  onDisconnect?: () => void;
};

export type MatchActionResult =
  | { ok: true }
  | {
      ok: false;
      reason: "not_supported" | "disconnected" | "not_joined" | "rejected";
      code?: string;
      message?: string;
    };

/** Devvit init / droplet lobby browser metadata (optional per backend). */
export type MatchSessionInfo = {
  matchId: string;
  displayName: string;
  postId?: string;
  seatsFilled?: number;
  seatsMax?: number;
};

/**
 * Backend-agnostic match room I/O.
 * Droplet: WebSocket + optional HTTP lobby join.
 * Devvit: HTTP + Devvit realtime.
 */
export type MatchTransport = {
  /** Load session context (Devvit init). No-op on droplet until join. */
  initSession?(): Promise<MatchSessionInfo | void>;

  /**
   * Enter lobby seating (HTTP on Devvit; droplet may already have tokens from REST join).
   */
  joinLobby(displayName: string): Promise<void>;

  /** One-shot public snapshot (HTTP fallback). */
  fetchPublicState?(): Promise<PublicEnvelope | null>;

  /** Per-player secrets — HTTP on Devvit; WS push on droplet. */
  fetchPrivateState?(): Promise<PrivateEnvelope | null>;

  /** Subscribe to public state updates. Returns unsubscribe. */
  subscribePublicState(
    channelId: string,
    onState: (state: PublicEnvelope) => void
  ): () => void;

  setListeners?(listeners: MatchTransportListeners): void;

  connectMatch?(params: {
    matchId: string;
    playerToken: string | null;
    displayName: string;
    playerId?: string;
  }): void;

  disconnect?(): void;

  sendReady(): Promise<MatchActionResult> | MatchActionResult;
  sendClientMessage(msg: ClientMessage): MatchActionResult | Promise<MatchActionResult>;
};

export function emptyMatchClientView(): MatchClientView {
  return { public: null, private: null };
}