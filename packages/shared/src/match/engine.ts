import {
  ALL_TEEN_IDS,
  LOBBY_SIZE,
  ROLE_DISPLAY,
  TEEN_DISPLAY_NAMES,
  isDevBotPlayerId,
  isCovenMasqueradeRole,
  type RoleId,
  type TeenId,
} from "../constants.js";
import { checkWin, factionOf } from "../win.js";
import { dealRandomizedPlacement, rolesInDeck } from "./deal.js";
import { legalHagCastTargets, tallyDayVotes } from "./day.js";
import { nextInvestigationHint, type SeerHintRotation } from "../seer-hints.js";
import {
  abilityJournalLineOnArm,
  buildVoteAbilityPanelState,
} from "../ability-ui.js";
import {
  roleJournalLinesOnDayVoteOpen,
  roleJournalLinesOnVoteSuppressed,
  roleJournalLinesOnDeal,
  roleJournalLinesOnHagCastBlocked,
  roleJournalLinesOnHagCastOpen,
  roleJournalLinesOnNightBegin,
} from "../role-briefing.js";
import {
  emptyNightActions,
  legalCovenKillTargets,
  legalTargetsForRole,
  resolveNight,
  seatIsLivingCoven,
  seatParticipatesInCovenKillVote,
  type NightActionRecord,
} from "./night.js";
import {
  buildNightStepsForDeck,
  parseNightActionStepId,
  stepId,
} from "./night-steps.js";
import type {
  InternalSeat,
  MatchConfig,
  MatchPhase,
  PublicSeat,
} from "./types.js";
import { DEFAULT_MATCH_CONFIG } from "./types.js";

/** Used only when `devMechanics` is enabled in tests. */
const DEV_ROLE_PREVIEW_CYCLE: readonly RoleId[] = [
  "wayfarer",
  "doubter",
  "herbalist",
  "seer",
  "constable",
  "village_hag",
  "witchfinder",
  "elder",
  "binder",
  "confessor",
  "witch",
  "matriarch",
  "false_witness",
  "mad_prophet",
] as const;

export type MatchEngineState = {
  matchId: string;
  phase: MatchPhase;
  round: number;
  seats: InternalSeat[];
  cantorLog: string[];
  winner: ReturnType<typeof checkWin>;
  nightStepIndex: number;
  nightSteps: ReturnType<typeof buildNightStepsForDeck>;
  nightActions: NightActionRecord;
  pendingSeerResults: Map<number, { targetSeatIndex: number; hint: string }>;
  seerHintRotations: Map<number, SeerHintRotation>;
  pendingMinisterNotes: Map<number, string>;
  pendingConfessorResults: Map<number, { targetSeatIndex: number; hint: string }>;
  confessorHintRotations: Map<number, SeerHintRotation>;
  binderHintRotations: Map<number, SeerHintRotation>;
  /** Target seat → who revealed and which teen sprite */
  pendingConfessorReveals: Map<
    number,
    { confessorSeatIndex: number; teenId: TeenId }
  >;
  playerJournal: Map<number, string[]>;
  witchHunterVoteUsed: boolean;
  dayVotes: Map<number, number | null>;
  dayVoteLocked: Set<number>;
  lastVoteTally: Record<number, number> | null;
  phaseEndsAtMs: number | null;
  /** Discussion vs vote within day phase */
  dayVoteOpen: boolean;
  lastNightRitualFailed: boolean;
  /** Witches lock a kill vote once per coven_kill step */
  covenKillVoteLocked: Set<number>;
  /** Intro discussion only — no vote, no deaths */
  introDayActive: boolean;
  /** Cantor calendar: first vote day is 2 (Day 1 = intro) */
  voteDayNumber: number;
  /** 1-based night index (Night 1 after intro) */
  nightNumber: number;
  pendingMinisterBurn: number | null;
  /** After circle vote — Village Hag chooses cast-out target */
  hagCastOpen: boolean;
  /** null = pass / no exile; undefined = not submitted yet */
  hagCastTarget: number | null | undefined;
  /** After first non-pass cast-out, Hag cannot use ability again this match */
  hagCastConsumed: boolean;
  /** Sister of Salves — one shield per match (pass does not consume) */
  herbalistSalveUsed: boolean;
  /** Minister (constable) — one accusation per match */
  ministerAccusationUsed: boolean;
  /** Seer — one inspection per match */
  seerInvestigationUsed: boolean;
  /** Confessor — one investigation per match */
  confessorInvestigationUsed: boolean;
  /** Stockade Binder — one cuff per match */
  binderCuffsUsed: boolean;
  /** Dev lobby — phase timers do not tick down while true */
  phaseTimerPaused: boolean;
};

function emptySeats(): InternalSeat[] {
  return Array.from({ length: LOBBY_SIZE }, (_, seatIndex) => ({
    seatIndex,
    playerId: null,
    displayName: null,
    teenId: null,
    roleId: null,
    alive: false,
    ready: false,
    revealedRoleId: null,
    castOutImmune: false,
    voteSilenced: false,
    voteBound: false,
  }));
}

export class MatchEngine {
  readonly state: MatchEngineState;
  readonly config: MatchConfig;
  private pausedPhaseRemainingMs: number | null = null;

  constructor(matchId: string, config: Partial<MatchConfig> = {}) {
    this.config = { ...DEFAULT_MATCH_CONFIG, ...config };
    this.state = {
      matchId,
      phase: "lobby",
      round: 0,
      seats: emptySeats(),
      cantorLog: [],
      winner: null,
      nightStepIndex: -1,
      nightSteps: [],
      nightActions: emptyNightActions(),
      pendingSeerResults: new Map(),
      seerHintRotations: new Map(),
      pendingMinisterNotes: new Map(),
      pendingConfessorResults: new Map(),
      confessorHintRotations: new Map(),
      binderHintRotations: new Map(),
      pendingConfessorReveals: new Map(),
      playerJournal: new Map(),
      witchHunterVoteUsed: false,
      dayVotes: new Map(),
      dayVoteLocked: new Set(),
      lastVoteTally: null,
      phaseEndsAtMs: null,
      dayVoteOpen: false,
      lastNightRitualFailed: false,
      covenKillVoteLocked: new Set(),
      introDayActive: false,
      voteDayNumber: 0,
      nightNumber: 0,
      pendingMinisterBurn: null,
      hagCastOpen: false,
      hagCastTarget: undefined,
      hagCastConsumed: false,
      herbalistSalveUsed: false,
      ministerAccusationUsed: false,
      seerInvestigationUsed: false,
      confessorInvestigationUsed: false,
      binderCuffsUsed: false,
      phaseTimerPaused: false,
    };
  }

  private log(text: string): void {
    this.state.cantorLog.push(text);
  }

  private pushPlayerJournal(seatIndex: number, line: string): void {
    const trimmed = line.trim();
    if (!trimmed) return;
    const prev = this.state.playerJournal.get(seatIndex) ?? [];
    if (prev.includes(trimmed)) return;
    this.state.playerJournal.set(seatIndex, [...prev, trimmed]);
  }

  private briefAllPlayersOnDeal(): void {
    for (const seat of this.state.seats) {
      if (!seat.roleId) continue;
      for (const line of roleJournalLinesOnDeal(seat.roleId)) {
        this.pushPlayerJournal(seat.seatIndex, line);
      }
    }
  }

  private briefDayVoteOpen(): void {
    for (const seat of this.state.seats) {
      if (!seat.alive || !seat.roleId) continue;
      for (const line of roleJournalLinesOnDayVoteOpen(
        seat.roleId,
        this.state.voteDayNumber
      )) {
        this.pushPlayerJournal(seat.seatIndex, line);
      }
      for (const line of roleJournalLinesOnVoteSuppressed(
        seat.voteSilenced,
        seat.voteBound
      )) {
        this.pushPlayerJournal(seat.seatIndex, line);
      }
    }
  }

  playerJournalForSeat(seatIndex: number): string[] {
    return this.state.playerJournal.get(seatIndex) ?? [];
  }

  private now(): number {
    return Date.now();
  }

  private schedule(ms: number): number | null {
    if (this.config.instantTimers) return null;
    return this.now() + ms;
  }

  /** Lobby phase only — update seated pilgrim nametag */
  setDisplayName(playerId: string, displayName: string): boolean {
    if (this.state.phase !== "lobby") return false;
    const seat = this.seatByPlayer(playerId);
    if (!seat) return false;
    seat.displayName = displayName;
    return true;
  }

  /** Join first open seat */
  join(playerId: string, displayName: string): number | null {
    const existing = this.seatByPlayer(playerId);
    if (existing) {
      if (displayName) existing.displayName = displayName;
      return existing.seatIndex;
    }
    if (this.state.phase !== "lobby") return null;
    const seat = this.state.seats.find((s) => s.playerId === null);
    if (!seat) return null;
    seat.playerId = playerId;
    seat.displayName = displayName;
    seat.ready = false;
    const seatIndex = seat.seatIndex;
    if (
      !this.config.skipAutoDealOnFull &&
      this.state.seats.every((s) => s.playerId !== null)
    ) {
      this.runDeal();
    }
    return seatIndex;
  }

  /** Legacy ready toggle — v1 auto-starts at 8/8 join; kept for protocol compatibility */
  setReady(playerId: string, ready = true): boolean {
    if (this.state.phase !== "lobby") return false;
    const seat = this.seatByPlayer(playerId);
    if (!seat) return false;
    seat.ready = ready;
    return true;
  }

  seatByPlayer(playerId: string): InternalSeat | undefined {
    return this.state.seats.find((s) => s.playerId === playerId);
  }

  /**
   * v1: disconnect / tab close / explicit leave all use this — no reconnect to the same seat.
   * Lobby: vacate staging slot. In match: seat leaves play (alive false) and win is rechecked.
   */
  playerDeparted(playerId: string): boolean {
    const seat = this.seatByPlayer(playerId);
    if (!seat) return false;

    if (this.state.phase === "lobby") {
      seat.playerId = null;
      seat.displayName = null;
      seat.ready = false;
      return true;
    }

    if (this.state.phase === "ended") {
      seat.playerId = null;
      return true;
    }

    const label = this.seatDisplayName(seat.seatIndex);
    const roleLabel = seat.roleId ? ROLE_DISPLAY[seat.roleId] : "Traveler";
    seat.playerId = null;
    if (seat.roleId && seat.alive) {
      seat.alive = false;
      seat.displayName = null;
      seat.teenId = null;
      this.clearSeatParticipation(seat.seatIndex);
      this.log(`${label} ${roleLabel} has left the game.`);
    }

    const win = this.checkWinInternal();
    if (win) {
      this.enterWin(win);
    }
    return true;
  }

  private clearSeatParticipation(seatIndex: number): void {
    this.state.dayVotes.delete(seatIndex);
    this.state.dayVoteLocked.delete(seatIndex);
    this.state.nightActions.covenVotes.delete(seatIndex);
  }

  /** Force deal for tests */
  forceDeal(rng?: () => number): void {
    this.runDeal(rng);
  }

  devResetToLobby(): void {
    this.state.phase = "lobby";
    this.state.round = 0;
    this.state.seats = emptySeats();
    this.state.cantorLog = [];
    this.state.winner = null;
    this.state.nightStepIndex = -1;
    this.state.nightSteps = [];
    this.state.nightActions = emptyNightActions();
    this.state.pendingSeerResults = new Map();
    this.state.seerHintRotations = new Map();
    this.state.pendingMinisterNotes = new Map();
    this.state.pendingConfessorResults = new Map();
    this.state.confessorHintRotations = new Map();
    this.state.pendingConfessorReveals = new Map();
    this.state.playerJournal = new Map();
    this.state.witchHunterVoteUsed = false;
    this.state.dayVotes = new Map();
    this.state.dayVoteLocked = new Set();
    this.state.lastVoteTally = null;
    this.state.phaseEndsAtMs = null;
    this.state.dayVoteOpen = false;
    this.state.lastNightRitualFailed = false;
    this.state.covenKillVoteLocked = new Set();
    this.state.introDayActive = false;
    this.state.voteDayNumber = 0;
    this.state.nightNumber = 0;
    this.state.pendingMinisterBurn = null;
    this.state.hagCastOpen = false;
    this.state.hagCastTarget = undefined;
    this.state.hagCastConsumed = false;
    this.state.herbalistSalveUsed = false;
    this.state.ministerAccusationUsed = false;
    this.state.seerInvestigationUsed = false;
    this.state.confessorInvestigationUsed = false;
    this.state.binderCuffsUsed = false;
    this.state.phaseTimerPaused = false;
    this.pausedPhaseRemainingMs = null;
    this.log("Dev lobby reset — take a seat to begin.");
  }

  /** Fill empty seats with bots and deal (dev mechanics lobby). */
  devStartMatchWithBots(): void {
    if (this.state.phase !== "lobby") return;
    for (const seat of this.state.seats) {
      if (!seat.playerId) {
        seat.playerId = `dev-bot-${seat.seatIndex}`;
        seat.displayName = `Bot ${seat.seatIndex + 1}`;
        seat.ready = true;
      }
    }
    this.runDeal();
  }

  devTogglePhaseTimerPause(): boolean {
    const st = this.state;
    if (st.phaseTimerPaused) {
      st.phaseTimerPaused = false;
      if (this.pausedPhaseRemainingMs !== null) {
        st.phaseEndsAtMs = this.schedule(this.pausedPhaseRemainingMs);
        this.pausedPhaseRemainingMs = null;
      }
      return false;
    }
    if (st.phaseEndsAtMs !== null) {
      this.pausedPhaseRemainingMs = Math.max(0, st.phaseEndsAtMs - Date.now());
      st.phaseEndsAtMs = null;
    }
    st.phaseTimerPaused = true;
    return true;
  }

  /** Advance one timer tick (day/night), or reset from ended, or start match from lobby. */
  devAdvancePhase(): void {
    if (this.state.phase === "ended") {
      this.devResetToLobby();
      return;
    }
    if (this.state.phase === "lobby") {
      this.devStartMatchWithBots();
      return;
    }
    if (this.state.phase === "night") {
      this.endNight();
      return;
    }
    if (this.state.phase === "day") {
      if (this.state.introDayActive) {
        this.endIntroDay();
      } else if (this.state.dayVoteOpen) {
        this.resolveDayVote();
      } else if (this.state.hagCastOpen) {
        if (this.state.hagCastTarget === undefined) {
          this.state.hagCastTarget = null;
        }
        this.resolveHagCastOut();
      }
      return;
    }
    if (this.state.phase === "dawn") {
      this.beginDay();
    }
  }

  /** Reset once-per-match charges so each dev role pick can exercise abilities fresh. */
  private devResetOncePerMatchFlags(): void {
    this.state.herbalistSalveUsed = false;
    this.state.ministerAccusationUsed = false;
    this.state.seerInvestigationUsed = false;
    this.state.confessorInvestigationUsed = false;
    this.state.binderCuffsUsed = false;
    this.state.witchHunterVoteUsed = false;
    this.state.hagCastConsumed = false;
    this.state.hagCastTarget = undefined;
    this.state.nightActions = emptyNightActions();
    this.state.covenKillVoteLocked = new Set();
    this.state.dayVoteLocked = new Set();
    this.state.dayVotes = new Map();
  }

  devSetPlayerRole(playerId: string, roleId: RoleId): RoleId | null {
    const seat = this.seatByPlayer(playerId);
    if (!seat || isDevBotPlayerId(playerId)) return null;
    if (this.state.phase === "lobby") {
      this.devStartMatchWithBots();
    }
    const seated = this.seatByPlayer(playerId);
    if (!seated) return null;
    seated.roleId = roleId;
    seated.alive = true;
    seated.revealedRoleId = null;
    seated.castOutImmune = false;
    if (!seated.teenId) {
      seated.teenId = ALL_TEEN_IDS[seated.seatIndex % ALL_TEEN_IDS.length]!;
    }
    if (this.config.devMechanics) {
      this.devResetOncePerMatchFlags();
    }
    this.state.playerJournal.set(seated.seatIndex, roleJournalLinesOnDeal(roleId));
    return roleId;
  }

  devCyclePlayerRole(playerId: string): RoleId | null {
    const seat = this.seatByPlayer(playerId);
    if (!seat || isDevBotPlayerId(playerId)) return null;
    if (this.state.phase === "lobby") {
      this.devStartMatchWithBots();
    }
    const seated = this.seatByPlayer(playerId);
    if (!seated) return null;
    const current = seated.roleId ?? DEV_ROLE_PREVIEW_CYCLE[0]!;
    const idx = DEV_ROLE_PREVIEW_CYCLE.indexOf(current);
    const next =
      DEV_ROLE_PREVIEW_CYCLE[(idx < 0 ? 0 : idx + 1) % DEV_ROLE_PREVIEW_CYCLE.length]!;
    return this.devSetPlayerRole(playerId, next);
  }

  /** Dev only — eliminate a seat to test death visuals (default: caller's seat). */
  devEliminateSeat(playerId: string, seatIndex?: number): string | null {
    if (!this.config.devMechanics) return "not_dev";
    if (this.state.phase === "ended") return "wrong_phase";
    const actor = this.seatByPlayer(playerId);
    if (!actor) return "not_seated";
    const idx = seatIndex ?? actor.seatIndex;
    const target = this.state.seats[idx];
    if (!target?.playerId || !target.alive) return "illegal_target";
    const name = this.seatDisplayName(idx);
    this.eliminateSeat(
      idx,
      `[Dev] ${name} is removed from the circle — testing death.`
    );
    return null;
  }

  private runDeal(rng?: () => number): void {
    this.state.phase = "deal";
    dealRandomizedPlacement(this.state.seats, rng, this.config.deckVersion);
    this.state.playerJournal = new Map();
    this.briefAllPlayersOnDeal();
    this.log("Everyone is seated.");
    this.state.round = 1;
    this.state.voteDayNumber = 0;
    this.state.nightNumber = 0;
    this.beginIntroDay();
  }

  /** Round 1 only — discussion, no vote; timer → night */
  private beginIntroDay(): void {
    this.state.phase = "day";
    this.state.introDayActive = true;
    this.state.dayVotes = new Map();
    this.state.dayVoteLocked = new Set();
    this.state.lastVoteTally = null;
    this.state.dayVoteOpen = false;
    this.state.phaseEndsAtMs = this.schedule(this.config.discussionMs);
  }

  beginNight(): void {
    this.state.introDayActive = false;
    this.state.phase = "night";
    this.state.nightActions = emptyNightActions();
    this.state.pendingMinisterBurn = null;
    this.state.covenKillVoteLocked = new Set();
    this.state.pendingMinisterNotes = new Map();
    this.state.nightStepIndex = 0;
    this.state.nightSteps = buildNightStepsForDeck(
      rolesInDeck(this.state.seats),
      this.state.round
    );
    this.state.nightNumber++;
    this.log("Bow your heads. The sanctum keeps its secrets.");
    for (const seat of this.state.seats) {
      if (!seat.alive || !seat.roleId) continue;
      for (const line of roleJournalLinesOnNightBegin(
        seat.roleId,
        this.state.nightNumber
      )) {
        this.pushPlayerJournal(seat.seatIndex, line);
      }
    }
    this.state.phaseEndsAtMs = this.schedule(this.config.nightStepMs);
  }

  /** Legacy step queue — used only by tests / bots until migrated; timer no longer advances steps. */
  advanceNightStep(): void {
    this.endNight();
  }

  currentNightStep(): {
    id: string;
    step: import("../constants.js").NightStep;
  } | null {
    const idx = this.state.nightStepIndex;
    if (idx < 0 || idx >= this.state.nightSteps.length) return null;
    const step = this.state.nightSteps[idx];
    return { id: stepId(this.state.round, idx, step), step };
  }

  submitNightAction(
    playerId: string,
    stepIdExpected: string,
    action: { kind: "pass" } | { kind: "target"; seatIndex: number }
  ): string | null {
    if (this.state.phase !== "night") return "wrong_phase";
    const parsed = parseNightActionStepId(stepIdExpected);
    if (!parsed || parsed.round !== this.state.round) return "wrong_step";
    const seat = this.seatByPlayer(playerId);
    if (!seat || !seat.alive || !seat.roleId) return "not_eligible";
    if (seat.voteBound) return "bound";

    const key = parsed.key;
    const pilgrimNightPower =
      key === "herbalist" ||
      key === "seer" ||
      key === "constable" ||
      key === "confessor" ||
      key === "binder";
    if (pilgrimNightPower && this.state.nightNumber !== 1) {
      return "wrong_phase";
    }

    if (key === "coven_kill") {
      if (!seatParticipatesInCovenKillVote(seat)) return "not_eligible";
      if (this.state.covenKillVoteLocked.has(seat.seatIndex)) return "vote_locked";
      if (action.kind === "pass") return "must_vote";
      const legal = legalCovenKillTargets(this.state.seats);
      if (!legal.includes(action.seatIndex)) return "illegal_target";
      this.state.nightActions.covenVotes.set(seat.seatIndex, action.seatIndex);
      this.state.covenKillVoteLocked.add(seat.seatIndex);
      return null;
    }
    if (key === "herbalist") {
      if (seat.roleId !== "herbalist") return "not_eligible";
      if (this.state.herbalistSalveUsed) return "already_used";
      if (this.state.nightActions.herbalistPassed || this.state.nightActions.herbalistTarget !== null) {
        return "vote_locked";
      }
      if (action.kind === "pass") {
        this.state.nightActions.herbalistPassed = true;
      } else {
        const legal = legalTargetsForRole(this.state.seats, seat.seatIndex, "herbalist");
        if (!legal.includes(action.seatIndex)) return "illegal_target";
        this.state.nightActions.herbalistTarget = action.seatIndex;
        this.state.herbalistSalveUsed = true;
      }
      return null;
    }
    if (key === "seer") {
      if (seat.roleId !== "seer") return "not_eligible";
      if (this.state.seerInvestigationUsed) return "already_used";
      if (this.state.nightActions.seerPassed || this.state.nightActions.seerTarget !== null) {
        return "vote_locked";
      }
      if (action.kind === "pass") {
        this.state.nightActions.seerPassed = true;
      } else {
        const legal = legalTargetsForRole(this.state.seats, seat.seatIndex, "seer");
        if (!legal.includes(action.seatIndex)) return "illegal_target";
        this.state.nightActions.seerTarget = action.seatIndex;
        this.state.seerInvestigationUsed = true;
      }
      return null;
    }
    if (key === "constable") {
      if (seat.roleId !== "constable") return "not_eligible";
      if (this.state.ministerAccusationUsed) return "already_used";
      if (this.state.nightActions.ministerTarget !== null) return "vote_locked";
      if (action.kind === "pass") return "must_vote";
      const legal = legalTargetsForRole(this.state.seats, seat.seatIndex, "constable");
      if (!legal.includes(action.seatIndex)) return "illegal_target";
      const target = this.state.seats[action.seatIndex];
      if (target?.castOutImmune) return "illegal_target";
      this.state.nightActions.ministerTarget = action.seatIndex;
      this.state.ministerAccusationUsed = true;
      return null;
    }
    if (key === "confessor") {
      if (seat.roleId !== "confessor") return "not_eligible";
      if (this.state.confessorInvestigationUsed) return "already_used";
      if (this.state.nightActions.confessorPassed || this.state.nightActions.confessorTarget !== null) {
        return "vote_locked";
      }
      if (action.kind === "pass") {
        this.state.nightActions.confessorPassed = true;
      } else {
        const legal = legalTargetsForRole(this.state.seats, seat.seatIndex, "confessor");
        if (!legal.includes(action.seatIndex)) return "illegal_target";
        this.state.nightActions.confessorTarget = action.seatIndex;
        this.state.confessorInvestigationUsed = true;
      }
      return null;
    }
    if (key === "binder") {
      if (seat.roleId !== "binder") return "not_eligible";
      if (this.state.binderCuffsUsed) return "already_used";
      if (this.state.nightActions.binderPassed || this.state.nightActions.binderTarget !== null) {
        return "vote_locked";
      }
      if (action.kind === "pass") {
        this.state.nightActions.binderPassed = true;
      } else {
        const legal = legalTargetsForRole(this.state.seats, seat.seatIndex, "binder");
        if (!legal.includes(action.seatIndex)) return "illegal_target";
        this.state.nightActions.binderTarget = action.seatIndex;
        this.state.binderCuffsUsed = true;
      }
      return null;
    }
    if (key === "matriarch") {
      if (seat.roleId !== "matriarch") return "not_eligible";
      if (
        this.state.nightActions.matriarchPassed ||
        this.state.nightActions.matriarchTarget !== null
      ) {
        return "vote_locked";
      }
      if (action.kind === "pass") {
        this.state.nightActions.matriarchPassed = true;
      } else {
        const legal = legalTargetsForRole(this.state.seats, seat.seatIndex, "matriarch");
        if (!legal.includes(action.seatIndex)) return "illegal_target";
        this.state.nightActions.matriarchTarget = action.seatIndex;
      }
      return null;
    }
    if (key === "mad_prophet") {
      if (seat.roleId !== "mad_prophet") return "not_eligible";
      if (
        this.state.nightActions.madProphetPassed ||
        this.state.nightActions.madProphetTarget !== null
      ) {
        return "vote_locked";
      }
      if (action.kind === "pass") {
        this.state.nightActions.madProphetPassed = true;
      } else {
        const legal = legalTargetsForRole(this.state.seats, seat.seatIndex, "mad_prophet");
        if (!legal.includes(action.seatIndex)) return "illegal_target";
        this.state.nightActions.madProphetTarget = action.seatIndex;
      }
      return null;
    }
    return "wrong_step";
  }

  submitWitchHunterVote(playerId: string, targetSeatIndex: number): string | null {
    if (this.state.phase !== "day" || !this.state.dayVoteOpen) return "wrong_phase";
    if (this.state.voteDayNumber < 2) return "wrong_phase";
    if (this.state.witchHunterVoteUsed) return "already_used";
    const seat = this.seatByPlayer(playerId);
    if (!seat || !seat.alive || seat.roleId !== "witchfinder") return "not_eligible";
    const target = this.state.seats[targetSeatIndex];
    if (!target?.alive || target.castOutImmune) return "illegal_target";
    this.state.witchHunterVoteUsed = true;
    const hunterName = this.seatDisplayName(seat.seatIndex);
    const targetName = this.seatDisplayName(targetSeatIndex);
    if (target.roleId === "witch") {
      this.eliminateSeat(
        targetSeatIndex,
        `The Witch Hunter's lone shot finds ${targetName}. The witch falls.`
      );
    } else {
      this.eliminateSeat(
        seat.seatIndex,
        `The Witch Hunter accused ${targetName} wrongly. ${hunterName} pays with their life.`
      );
    }
    return null;
  }

  private eliminateSeat(seatIndex: number, cantorLine: string): void {
    const s = this.state.seats[seatIndex];
    if (!s?.alive) return;
    s.alive = false;
    s.revealedRoleId = s.roleId;
    this.clearSeatParticipation(seatIndex);
    this.log(cantorLine);
    const win = this.checkWinInternal();
    if (win) {
      this.enterWin(win);
    }
  }

  /** Advance when timers fire or all required actions received (simplified: manual advance in instant mode) */
  endNight(): void {
    if (this.state.phase === "ended") return;
    const res = resolveNight(this.state.seats, this.state.nightActions, true);
    const ministerSeat = this.state.seats.find((s) => s.alive && s.roleId === "constable");
    const ministerTargetIdx = this.state.nightActions.ministerTarget;
    if (
      ministerSeat &&
      ministerTargetIdx !== null &&
      this.state.nightActions.ministerTarget !== undefined
    ) {
      const target = this.state.seats[ministerTargetIdx];
      const targetName = this.seatDisplayName(ministerTargetIdx);
      if (target?.alive && target.castOutImmune) {
        this.state.pendingMinisterNotes.set(
          ministerSeat.seatIndex,
          `You accused ${targetName}, but the Village Hag's threshold shields them tonight.`
        );
      } else if (
        target?.alive &&
        target.roleId &&
        factionOf(target.roleId) === "coven"
      ) {
        this.state.pendingMinisterBurn = ministerTargetIdx;
      } else if (target?.alive) {
        this.state.pendingMinisterNotes.set(
          ministerSeat.seatIndex,
          `You accused ${targetName}, but the sanctum does not condemn them.`
        );
      }
    }
    this.state.lastNightRitualFailed = res.ritualFailed;
    this.state.pendingSeerResults = new Map();
    this.state.pendingConfessorResults = new Map();
    this.state.pendingConfessorReveals = new Map();
    if (!this.state.nightActions.seerPassed && this.state.nightActions.seerTarget !== null) {
      const seerSeat = this.state.seats.find((s) => s.alive && s.roleId === "seer");
      const target = this.state.seats[this.state.nightActions.seerTarget];
      if (seerSeat && target?.alive && target.roleId) {
        const rot = this.state.seerHintRotations.get(seerSeat.seatIndex) ?? new Map();
        const { hint, rotation } = nextInvestigationHint(
          "seer",
          target.roleId,
          rot
        );
        this.state.seerHintRotations.set(seerSeat.seatIndex, rotation);
        this.state.pendingSeerResults.set(seerSeat.seatIndex, {
          targetSeatIndex: this.state.nightActions.seerTarget,
          hint,
        });
      }
    }
    if (
      !this.state.nightActions.confessorPassed &&
      this.state.nightActions.confessorTarget !== null
    ) {
      const confessorSeat = this.state.seats.find((s) => s.alive && s.roleId === "confessor");
      const targetIdx = this.state.nightActions.confessorTarget;
      const target = this.state.seats[targetIdx];
      if (confessorSeat && target?.alive && target.roleId && confessorSeat.teenId) {
        const rot =
          this.state.confessorHintRotations.get(confessorSeat.seatIndex) ?? new Map();
        const { hint, rotation } = nextInvestigationHint(
          "confessor",
          target.roleId,
          rot
        );
        this.state.confessorHintRotations.set(confessorSeat.seatIndex, rotation);
        this.state.pendingConfessorResults.set(confessorSeat.seatIndex, {
          targetSeatIndex: targetIdx,
          hint,
        });
        this.state.pendingConfessorReveals.set(targetIdx, {
          confessorSeatIndex: confessorSeat.seatIndex,
          teenId: confessorSeat.teenId,
        });
        const confessorName = TEEN_DISPLAY_NAMES[confessorSeat.teenId];
        this.pushPlayerJournal(
          confessorSeat.seatIndex,
          `You confessed toward ${this.seatDisplayName(targetIdx)}. Hint: ${hint}`
        );
        this.pushPlayerJournal(
          targetIdx,
          `Someone leaned close — you glimpse their face: ${confessorName}. Hint: ${hint}`
        );
      }
    }
    this.state.phase = "dawn";
    this.state.phaseEndsAtMs = null;

    if (res.killedSeatIndices.length === 0 && !res.ritualFailed) {
      this.log("The moon passes; all still breathe.");
    }
    if (res.ritualFailed) {
      this.log("Something wicked walked the circle, but one fate was turned aside.");
    }
    if (res.herbalistSalveUnusedOnTarget !== null) {
      const salvedName = this.seatDisplayName(res.herbalistSalveUnusedOnTarget);
      this.log(
        `The Herbalist saved ${salvedName}, but ${salvedName} was not a kill target tonight.`
      );
      const herbSeat = this.state.seats.find((s) => s.alive && s.roleId === "herbalist");
      if (herbSeat) {
        this.pushPlayerJournal(
          herbSeat.seatIndex,
          `Your salve shielded ${salvedName}, but no cauldron or wild stroke sought them tonight.`
        );
      }
    }
    for (const idx of res.killedSeatIndices) {
      const name = this.seatDisplayName(idx);
      this.log(`When light returned, ${name} was gone.`);
      const s = this.state.seats[idx];
      if (s) {
        s.alive = false;
        s.revealedRoleId = s.roleId;
      }
    }
    if (this.state.pendingMinisterBurn !== null) {
      const idx = this.state.pendingMinisterBurn;
      const name = this.seatDisplayName(idx);
      this.log(`The Minister's accusation finds ${name} guilty. The witch burns at the stake.`);
      const s = this.state.seats[idx];
      if (s?.alive) {
        s.alive = false;
        s.revealedRoleId = s.roleId;
      }
      this.state.pendingMinisterBurn = null;
    }

    for (const s of this.state.seats) {
      s.voteSilenced = false;
      s.voteBound = false;
    }
    if (
      !this.state.nightActions.binderPassed &&
      this.state.nightActions.binderTarget !== null
    ) {
      const binderSeat = this.state.seats.find((s) => s.alive && s.roleId === "binder");
      const targetIdx = this.state.nightActions.binderTarget;
      const target = this.state.seats[targetIdx];
      if (binderSeat && target?.alive && target.roleId) {
        const rot = this.state.binderHintRotations.get(binderSeat.seatIndex) ?? new Map();
        const { hint, rotation } = nextInvestigationHint(
          "binder",
          target.roleId,
          rot
        );
        this.state.binderHintRotations.set(binderSeat.seatIndex, rotation);
        const targetName = this.seatDisplayName(targetIdx);
        this.pushPlayerJournal(
          binderSeat.seatIndex,
          `Stockade Binder — Iron cuffs on ${targetName}: ${hint}`
        );
        if (factionOf(target.roleId) === "coven") {
          target.voteBound = true;
          this.log(`${targetName} stands bound at the stockade.`);
          this.pushPlayerJournal(
            binderSeat.seatIndex,
            `The hidden craft holds ${targetName} — they cannot vote or act until the next dawn.`
          );
          this.pushPlayerJournal(
            targetIdx,
            `Iron cuffs from the Stockade Binder — you may speak, but you cannot vote or use night powers until dawn.`
          );
        }
      }
    }
    if (
      !this.state.nightActions.matriarchPassed &&
      this.state.nightActions.matriarchTarget !== null
    ) {
      const idx = this.state.nightActions.matriarchTarget;
      const target = this.state.seats[idx];
      if (target?.alive) {
        target.voteSilenced = true;
        const name = this.seatDisplayName(idx);
        this.log(`${name} has been silenced.`);
        const mother = this.state.seats.find((s) => s.alive && s.roleId === "matriarch");
        if (mother) {
          this.pushPlayerJournal(
            mother.seatIndex,
            `Coven Mother — Silence: ${name} cannot raise a hand in the circle vote today.`
          );
        }
        this.pushPlayerJournal(
          idx,
          `The Coven Mother's veil falls on you — you may speak, but you cannot vote in today's circle.`
        );
      }
    }

    for (const s of this.state.seats) {
      if (!s.alive || !s.castOutImmune) continue;
      const name = this.seatDisplayName(s.seatIndex);
      this.log(`The Village Hag's exile is fulfilled. ${name} does not return.`);
      s.alive = false;
      s.castOutImmune = false;
      s.revealedRoleId = s.roleId;
    }

    const win = this.checkWinInternal();
    if (win) {
      this.enterWin(win);
      return;
    }
    this.beginDay();
  }

  private seatDisplayName(seatIndex: number): string {
    const s = this.state.seats[seatIndex];
    if (!s) return `Seat ${seatIndex}`;
    return s.displayName ?? s.teenId ?? `Seat ${seatIndex}`;
  }

  /** Post-night vote day — voting open immediately */
  beginDay(): void {
    this.state.phase = "day";
    this.state.introDayActive = false;
    this.state.dayVotes = new Map();
    this.state.dayVoteLocked = new Set();
    this.state.lastVoteTally = null;
    this.state.dayVoteOpen = true;
    this.state.voteDayNumber = this.state.voteDayNumber === 0 ? 2 : this.state.voteDayNumber + 1;
    this.log("VOTE THE WITCH!");
    this.log("VOTE THE WITCH!");
    this.log("VOTE THE WITCH!");
    this.briefDayVoteOpen();
    this.state.phaseEndsAtMs = this.schedule(this.config.voteMs);
  }

  /** End intro discussion (timer) — skips vote and enters night */
  endIntroDay(): void {
    if (this.state.phase !== "day" || !this.state.introDayActive) return;
    this.beginNight();
  }

  submitDayVote(playerId: string, targetSeatIndex: number | null): string | null {
    if (this.state.phase !== "day") return "wrong_phase";
    if (!this.state.dayVoteOpen || this.state.introDayActive) return "wrong_phase";
    const seat = this.seatByPlayer(playerId);
    if (!seat || !seat.alive || seat.castOutImmune) return "not_eligible";
    if (seat.voteSilenced) return "silenced";
    if (seat.voteBound) return "bound";
    if (this.state.dayVoteLocked.has(seat.seatIndex)) return "vote_locked";
    if (targetSeatIndex !== null) {
      const target = this.state.seats[targetSeatIndex];
      if (!target?.alive || target.castOutImmune) return "illegal_target";
    }
    this.state.dayVotes.set(seat.seatIndex, targetSeatIndex);
    this.state.dayVoteLocked.add(seat.seatIndex);
    return null;
  }

  resolveDayVote(): void {
    if (this.state.phase !== "day" || !this.state.dayVoteOpen) return;
    for (const s of this.state.seats) {
      s.voteSilenced = false;
    }
    this.state.dayVoteOpen = false;
    const result = tallyDayVotes(this.state.seats, this.state.dayVotes);
    this.state.lastVoteTally = result.tally;

    if (result.executed === null) {
      this.log("The vote could not agree; no one burns today.");
    } else {
      const name = this.seatDisplayName(result.executed);
      this.eliminateSeat(
        result.executed,
        `The vote burns ${name}.`
      );
    }

    if (this.state.winner) {
      return;
    }

    if (this.livingVillageHag() && !this.state.hagCastConsumed) {
      this.beginHagCastPhase();
      return;
    }

    this.state.round++;
    this.beginNight();
  }

  private livingVillageHag(): InternalSeat | undefined {
    return this.state.seats.find(
      (s) => s.alive && s.roleId === "village_hag" && s.playerId
    );
  }

  private beginHagCastPhase(): void {
    this.state.hagCastOpen = true;
    this.state.hagCastTarget = undefined;
    this.log("The Village Hag must name who crosses the threshold tonight.");
    for (const seat of this.state.seats) {
      if (!seat.alive || !seat.playerId) continue;
      if (seat.roleId === "village_hag") {
        for (const line of roleJournalLinesOnHagCastOpen()) {
          this.pushPlayerJournal(seat.seatIndex, line);
        }
      } else {
        for (const line of roleJournalLinesOnHagCastBlocked()) {
          this.pushPlayerJournal(seat.seatIndex, line);
        }
      }
    }
    this.state.phaseEndsAtMs = this.schedule(this.config.hagCastMs);
  }

  submitHagCastOut(playerId: string, targetSeatIndex: number | null): string | null {
    if (this.state.phase !== "day" || !this.state.hagCastOpen) return "wrong_phase";
    const seat = this.seatByPlayer(playerId);
    if (!seat || !seat.alive || seat.roleId !== "village_hag" || seat.castOutImmune) {
      return "not_eligible";
    }
    if (this.state.hagCastConsumed) return "already_used";
    if (this.state.hagCastTarget !== undefined) return "already_used";
    if (targetSeatIndex !== null) {
      const legal = legalHagCastTargets(this.state.seats, seat.seatIndex);
      if (!legal.includes(targetSeatIndex)) return "illegal_target";
    }
    this.state.hagCastTarget = targetSeatIndex;
    this.resolveHagCastOut();
    return null;
  }

  resolveHagCastOut(): void {
    if (this.state.phase !== "day" || !this.state.hagCastOpen) return;
    this.state.hagCastOpen = false;
    this.state.phaseEndsAtMs = null;

    const target =
      this.state.hagCastTarget === undefined ? null : this.state.hagCastTarget;
    if (target !== null) {
      const s = this.state.seats[target];
      const name = this.seatDisplayName(target);
      if (s?.alive) {
        s.castOutImmune = true;
        this.state.hagCastConsumed = true;
        this.log(
          `The Village Hag casts ${name} beyond the threshold. Until dawn, no blade or hex may touch them.`
        );
        const hagSeat = this.state.seats.find((x) => x.roleId === "village_hag");
        if (hagSeat) {
          this.pushPlayerJournal(
            hagSeat.seatIndex,
            `Village Hag — Cast-out: You marked ${name}. You cannot cross another soul this pilgrimage.`
          );
        }
      }
    } else {
      this.log("The Village Hag declares no exile this dawn.");
    }

    const win = this.checkWinInternal();
    if (win) {
      this.enterWin(win);
      return;
    }

    this.state.round++;
    this.beginNight();
  }

  private checkWinInternal() {
    const roster = this.state.seats
      .filter((s) => s.roleId)
      .map((s) => ({
        seatIndex: s.seatIndex,
        alive: s.alive,
        roleId: s.roleId!,
      }));
    return checkWin(roster);
  }

  private enterWin(win: NonNullable<ReturnType<typeof checkWin>>): void {
    this.state.phase = "ended";
    this.state.winner = win;
    this.state.phaseEndsAtMs = null;
    this.log(
      win.winner === "pilgrim"
        ? "The witches are rooted out. The road is clear."
        : "The hidden craft has the numbers. The sanctum belongs to them."
    );
  }

  toPublicSeats(): PublicSeat[] {
    return this.state.seats.map((s) => ({
      seatIndex: s.seatIndex,
      playerId: s.playerId,
      displayName: s.displayName,
      teenId: s.teenId,
      alive: s.alive,
      castOutBeyondThreshold: s.castOutImmune,
      revealedRoleId: s.revealedRoleId,
      ready: s.ready,
    }));
  }

  covenAllyIndices(forSeatIndex: number): number[] {
    const seat = this.state.seats[forSeatIndex];
    if (!seat?.roleId || factionOf(seat.roleId) !== "coven") return [];
    if (seat.roleId && isCovenMasqueradeRole(seat.roleId)) return [];
    return this.state.seats
      .filter(
        (s) =>
          seatIsLivingCoven(s) && s.seatIndex !== forSeatIndex,
      )
      .map((s) => s.seatIndex);
  }

  covenKillVoteProgress(): { submitted: number; eligible: number } {
    const eligible = this.state.seats.filter((s) =>
      seatParticipatesInCovenKillVote(s),
    ).length;
    return {
      submitted: this.state.covenKillVoteLocked.size,
      eligible,
    };
  }

  currentNightStepKind(): import("../constants.js").NightStep["kind"] | null {
    return this.currentNightStep()?.step.kind ?? null;
  }

  abilityPanelStateForSeat(seatIndex: number): ReturnType<typeof buildVoteAbilityPanelState> {
    const seat = this.state.seats[seatIndex];
    const covenLocked = this.state.covenKillVoteLocked.has(seatIndex);
    const myCoven = covenLocked
      ? (this.state.nightActions.covenVotes.get(seatIndex) ?? null)
      : null;
    const engSlice = {
      phase: this.state.phase,
      round: this.state.round,
      seats: this.state.seats,
      introDayActive: this.state.introDayActive,
      dayVoteOpen: this.state.dayVoteOpen,
      hagCastOpen: this.state.hagCastOpen,
      hagCastConsumed: this.state.hagCastConsumed,
      herbalistSalveUsed: this.state.herbalistSalveUsed,
      ministerAccusationUsed: this.state.ministerAccusationUsed,
      seerInvestigationUsed: this.state.seerInvestigationUsed,
      confessorInvestigationUsed: this.state.confessorInvestigationUsed,
      binderCuffsUsed: this.state.binderCuffsUsed,
      nightNumber: this.state.nightNumber,
      hagCastTarget: this.state.hagCastTarget,
      voteDayNumber: this.state.voteDayNumber,
      witchHunterVoteUsed: this.state.witchHunterVoteUsed,
      dayVoteLocked: this.state.dayVoteLocked,
      dayVotes: this.state.dayVotes,
      nightActions: this.state.nightActions,
      covenKillVoteLocked: this.state.covenKillVoteLocked,
    };
    return buildVoteAbilityPanelState(
      engSlice,
      seatIndex,
      seat?.roleId ?? null,
      seat?.alive ?? false,
      covenLocked,
      myCoven
    );
  }

  logAbilityArm(playerId: string): string | null {
    const seat = this.seatByPlayer(playerId);
    if (!seat?.alive || !seat.roleId) return "not_eligible";
    const panel = this.abilityPanelStateForSeat(seat.seatIndex);
    if (!panel.ability.showButton || !panel.ability.available) {
      return "wrong_phase";
    }
    const line = abilityJournalLineOnArm(
      panel.ability.label,
      panel.ability.description
    );
    this.pushPlayerJournal(seat.seatIndex, line);
    return null;
  }

  isPlayerEligibleForCurrentNightStep(playerId: string): boolean {
    if (this.state.phase !== "night") return false;
    const seat = this.seatByPlayer(playerId);
    if (!seat?.alive || !seat.roleId) return false;
    const panel = this.abilityPanelStateForSeat(seat.seatIndex);
    return panel.panelVisible && panel.ability.available;
  }
}