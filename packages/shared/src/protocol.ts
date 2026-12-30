import type { Faction, RoleId, TeenId } from "./constants.js";
import type { WinResult } from "./win.js";
import type { AbilityChromeState, CircleVoteChromeState } from "./ability-ui.js";
import type { MatchPhase, PublicSeat } from "./match/types.js";

/**
 * Client ↔ server wire protocol.
 * SECURITY: Never put other players' role_id or private night targets in public payloads.
 * Use PrivateEnvelope for per-connection secrets.
 */

export type ChatChannel = "universal" | "lobby" | "graveyard" | "coven";

export type ClientMessage =
  | { type: "join"; matchId: string; playerToken: string; displayName: string }
  | { type: "ready" }
  | { type: "night_action"; stepId: string; action: NightActionPayload }
  | { type: "day_vote"; targetSeatIndex: number | null }
  | { type: "hag_cast_out"; targetSeatIndex: number | null }
  | { type: "ability_arm" }
  | { type: "witch_hunter_vote"; targetSeatIndex: number }
  /** Server routes by connection: universal hub vs lobby match room */
  | { type: "chat"; text: string }
  | { type: "profile_update"; displayName: string }
  /** Same outcome as WebSocket disconnect in v1 (no reconnect). */
  | { type: "leave_match" };

/** Real-time chat line — not mixed into Cantor log */
export type ChatLineMessage = {
  type: "chat_line";
  channel: ChatChannel;
  /** Present when channel === "lobby" or "graveyard" */
  lobbyId?: string;
  senderName: string;
  text: string;
  atMs: number;
};

export type NightActionPayload =
  | { kind: "pass" }
  | { kind: "target"; seatIndex: number };

/** Coven kill: each coven member submits vote; server tallies majority */
export type CovenKillVotePayload = NightActionPayload;

export type ServerMessage =
  | { type: "error"; code: string; message: string }
  | { type: "cantor_line"; text: string; phase: MatchPhase }
  | {
      type: "phase_tick";
      phase: MatchPhase;
      round: number;
      voteDayNumber: number;
      nightNumber: number;
      endsAtMs: number | null;
    }
  | ChatLineMessage
  | PublicEnvelope
  | PrivateEnvelope;

/** Broadcast to all connections in the match */
export type PublicEnvelope = {
  type: "state_snapshot";
  matchId: string;
  phase: MatchPhase;
  round: number;
  /** 0 during Day 1 intro; 2+ on vote days */
  voteDayNumber: number;
  /** Nights completed this match (1 = first coven kill night after intro) */
  nightNumber: number;
  nightStepId: string | null;
  seats: PublicSeat[];
  cantorLog: string[];
  winner: WinResult;
  lobby: {
    fillCount: number;
    readyCount: number;
    required: number;
    semiOpenHint: string;
  };
  day: {
    subphase: "discussion" | "vote" | "hag_cast" | null;
    discussionEndsAtMs: number | null;
    voteEndsAtMs: number | null;
    votesSubmitted: number;
    votesEligible: number;
    /** Populated after day vote resolves (before next night) */
    lastVoteTally: Record<number, number> | null;
    /** Round ≥ 2 vote day — Witch Hunter may take separate shot */
    witchHunterVoteOpen: boolean;
    /** Living Village Hag chooses exile after circle vote */
    hagCastOpen: boolean;
    hagCastEndsAtMs: number | null;
  };
  night: {
    /** True during coven_kill step — witches use kill vote UI */
    covenKillActive: boolean;
    covenVotesSubmitted: number;
    covenVotesEligible: number;
    /** Night step timer (when not paused) */
    stepEndsAtMs: number | null;
  };
};

/**
 * Sent only to the owning connection — never broadcast.
 * Includes role_id, faction, seer results, coven ally list, open action window.
 */
export type PrivateEnvelope = {
  type: "private_state";
  seatIndex: number | null;
  /** False when eliminated — use graveyard chat; no votes or night actions */
  alive: boolean;
  roleId: RoleId | null;
  faction: Faction | null;
  teenId: TeenId | null;
  day: {
    voteLocked: boolean;
    myVoteTarget: number | null;
    /** Coven Mother silence — circle vote blocked today */
    voteSilenced: boolean;
    /** Stockade Binder — circle vote blocked until next dawn */
    voteBound: boolean;
  };
  night: {
    stepId: string | null;
    legalTargets: number[];
    canPass: boolean;
    /** Coven only — seat indices of allies (names resolved client-side from public seats) */
    covenAllySeatIndices: number[];
    /** Seer only — last investigation this night / dawn reveal */
    seerResult: { targetSeatIndex: number; hint: string } | null;
    ministerNote: string | null;
    /** Coven kill step — witch has locked a victim vote */
    covenKillVoteLocked: boolean;
    myCovenKillTarget: number | null;
  };
  witchHunter: {
    canTakeShot: boolean;
    shotUsed: boolean;
  };
  villageHag: {
    canCastOut: boolean;
    castLocked: boolean;
    /** True after Hag successfully cast out one target (Pass does not consume) */
    castConsumed: boolean;
    legalTargets: number[];
    myCastTarget: number | null;
  };
  voteAbility: {
    panelVisible: boolean;
    portraitsGreyed: boolean;
    circleVote: CircleVoteChromeState;
    ability: AbilityChromeState;
  };
  /** Private match-chat lines for this seat only (role briefings, voting reminders). */
  playerJournal: string[];
  confessor: {
    /** Confessor only — last hint this dawn */
    hintResult: { targetSeatIndex: number; hint: string } | null;
    /** Target only — who leaned on you and which teen they wear */
    revealedConfessor: { confessorSeatIndex: number; teenId: TeenId } | null;
  };
};