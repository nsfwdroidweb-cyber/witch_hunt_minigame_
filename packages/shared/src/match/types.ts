import type { RoleId, TeenId } from "../constants.js";
import type { WinResult } from "../win.js";

export type MatchPhase =
  | "lobby"
  | "deal"
  | "night"
  | "dawn"
  | "day"
  | "ended";

/** Public seat — no role_id */
export type PublicSeat = {
  seatIndex: number;
  playerId: string | null;
  displayName: string | null;
  teenId: TeenId | null;
  alive: boolean;
  /** Village Hag cast-out — untouchable until dawn; then leaves the circle */
  castOutBeyondThreshold: boolean;
  /** Set when eliminated (unless mystery mode) */
  revealedRoleId: RoleId | null;
  ready: boolean;
};

export type InternalSeat = {
  seatIndex: number;
  playerId: string | null;
  displayName: string | null;
  teenId: TeenId | null;
  roleId: RoleId | null;
  alive: boolean;
  ready: boolean;
  revealedRoleId: RoleId | null;
  /** Village Hag cast-out: alive but untouchable until next dawn, then eliminated */
  castOutImmune: boolean;
  /** Coven Mother — cannot circle-vote this vote day (may still speak in chat) */
  voteSilenced: boolean;
  /** Stockade Binder — through next dawn: no circle vote and no night actions */
  voteBound: boolean;
};

export type NightResolution = {
  killedSeatIndices: number[];
  /** Coven ritual failed (protected) — public at dawn without naming protect target */
  ritualFailed: boolean;
  /** Salve placed on someone neither coven nor mad prophet targeted */
  herbalistSalveUnusedOnTarget: number | null;
  seerResults: Map<number, { targetSeatIndex: number; hint: string }>;
};

export type DeckVersion = "v1" | "v2" | "v3";

export type MatchConfig = {
  discussionMs: number;
  voteMs: number;
  /** Village Hag cast-out subphase after circle vote (same calendar day). */
  hagCastMs: number;
  /** Duration of the whole night phase (one timer for all night actions). */
  nightStepMs: number;
  /** Instant timers for unit tests */
  instantTimers: boolean;
  deckVersion: DeckVersion;
  /** Do not auto-deal when 8/8 (dev mechanics lobby). */
  skipAutoDealOnFull?: boolean;
  devMechanics?: boolean;
};

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  discussionMs: 30_000,
  voteMs: 45_000,
  hagCastMs: 15_000,
  nightStepMs: 45_000,
  instantTimers: false,
  deckVersion: "v3",
};

export type MatchEndState = WinResult;