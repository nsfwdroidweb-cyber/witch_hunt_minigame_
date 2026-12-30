import { wsMessageTooLarge } from "./security/ws-limits.js";
import { PerConnectionRateLimit } from "./security/ws-rate-limit.js";
import {
  isDevBotPlayerId,
  LOBBY_SIZE,
  SEMI_OPEN_LOBBY_HINT,
  type ClientMessage,
  type JoinClaims,
  type PrivateEnvelope,
  type PublicEnvelope,
  type ServerMessage,
  MatchEngine,
  legalCovenKillTargets,
  legalTargetsForRole,
  factionOf,
  validateDisplayName,
  validateChatText,
  dayVoteProgress,
  legalHagCastTargets,
} from "@witch-hunt/shared";
import WebSocket from "ws";
import { verifyJoinToken } from "./auth/join-token.js";

type Connection = {
  ws: WebSocket;
  playerId: string;
  msgRate: PerConnectionRateLimit;
};

/**
 * One match room — authoritative state in MatchEngine.
 * Per-connection private payloads never include other players' roles or night targets.
 */
export type MatchRoomAuth = {
  joinSecret: string;
  allowLegacyQueryJoin?: boolean;
};

export type MatchRoomHooks = {
  /** 8/8 join or deal left lobby phase — spawn next browser lobby if under cap */
  onLobbySealed?: () => void;
};

const LOBBY_SEAT_GHOST_MS = Math.max(
  15_000,
  Number(process.env.LOBBY_SEAT_GHOST_SEC ?? 90) * 1000
);

export class MatchRoom {
  readonly engine: MatchEngine;
  private connections = new Map<string, Connection>();
  private readonly auth: MatchRoomAuth;
  private readonly hooks: MatchRoomHooks;
  /** Seated in lobby with no active WebSocket — vacate after LOBBY_SEAT_GHOST_MS. */
  private lobbyGhostSince = new Map<string, number>();

  constructor(matchId: string, auth: MatchRoomAuth, hooks: MatchRoomHooks = {}) {
    this.auth = auth;
    this.hooks = hooks;
    const deckEnv = process.env.WITCH_HUNT_DECK_VERSION;
    const deckVersion =
      deckEnv === "v1" || deckEnv === "v2" || deckEnv === "v3" ? deckEnv : "v3";
    this.engine = new MatchEngine(matchId, {
      deckVersion,
    });
    this.tickInterval = setInterval(() => this.onTimerTick(), 1000);
  }

  private tickInterval: ReturnType<typeof setInterval>;

  dispose(): void {
    clearInterval(this.tickInterval);
  }

  private notifyLobbyCapacityIfNeeded(): void {
    const fill = this.engine.state.seats.filter((s) => s.playerId !== null).length;
    if (this.engine.state.phase !== "lobby") {
      this.hooks.onLobbySealed?.();
      return;
    }
    if (fill >= LOBBY_SIZE) {
      this.hooks.onLobbySealed?.();
    }
  }

  addConnection(playerId: string, ws: WebSocket): void {
    const prev = this.connections.get(playerId);
    if (prev && prev.ws !== ws && prev.ws.readyState === WebSocket.OPEN) {
      prev.ws.close(4000, "connection_replaced");
    }
    this.connections.set(playerId, { ws, playerId, msgRate: new PerConnectionRateLimit() });
    this.lobbyGhostSince.delete(playerId);
  }

  removeConnection(playerId: string): void {
    this.connections.delete(playerId);
  }

  /**
   * WS close / tab kill / leave_match — vacate lobby seat or eliminate in-match pilgrim.
   * Ignores stale sockets after a newer connection replaced this one.
   */
  handleDisconnect(playerId: string, ws: WebSocket): void {
    const conn = this.connections.get(playerId);
    if (!conn || conn.ws !== ws) return;
    this.removeConnection(playerId);
    if (this.engine.state.phase === "lobby") {
      this.broadcast();
      return;
    }
    if (this.engine.playerDeparted(playerId)) {
      this.broadcast();
    }
  }

  /** HTTP leave or client navigation away before WebSocket connects. */
  vacatePlayer(playerId: string): boolean {
    if (!this.engine.seatByPlayer(playerId)) return false;
    const conn = this.connections.get(playerId);
    if (conn?.ws.readyState === WebSocket.OPEN) {
      conn.ws.close(4401, "left_lobby");
      return true;
    }
    if (this.engine.playerDeparted(playerId)) {
      this.broadcast();
      return true;
    }
    return false;
  }

  handleMessage(playerId: string, raw: string): void {
    const conn = this.connections.get(playerId);
    if (conn && !conn.msgRate.allow()) {
      this.sendTo(playerId, {
        type: "error",
        code: "rate_limited",
        message: "Slow down",
      });
      return;
    }
    if (wsMessageTooLarge(raw)) {
      this.sendTo(playerId, {
        type: "error",
        code: "message_too_large",
        message: "Message too large",
      });
      return;
    }
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw) as ClientMessage;
    } catch {
      this.sendTo(playerId, { type: "error", code: "bad_json", message: "Invalid JSON" });
      return;
    }

    switch (msg.type) {
      case "join": {
        const authResult = this.verifyJoinAuth(playerId, msg);
        if (!authResult.ok) {
          this.sendTo(playerId, {
            type: "error",
            code: authResult.code,
            message: authResult.message,
          });
          break;
        }
        const nameParsed = validateDisplayName(msg.displayName);
        if (!nameParsed.ok) {
          this.sendTo(playerId, {
            type: "error",
            code: "invalid_display_name",
            message: nameParsed.code,
          });
          break;
        }
        const joinName = nameParsed.name;
        const seatIndex = this.engine.join(authResult.playerId, joinName);
        if (seatIndex === null) {
          this.sendTo(playerId, {
            type: "error",
            code: "lobby_full",
            message: "Lobby full or not in lobby phase",
          });
        } else if (!this.engine.seatByPlayer(authResult.playerId)) {
          this.sendTo(playerId, {
            type: "error",
            code: "not_in_lobby",
            message: "Player not on this lobby roster",
          });
        } else {
          this.notifyLobbyCapacityIfNeeded();
        }
        this.broadcast();
        break;
      }
      case "ready":
        this.engine.setReady(playerId, true);
        this.broadcast();
        break;
      case "night_action": {
        const err = this.engine.submitNightAction(playerId, msg.stepId, msg.action);
        if (err) {
          this.sendTo(playerId, { type: "error", code: err, message: err });
        } else {
          this.tryAutoAdvanceNightStep();
          this.broadcast();
        }
        break;
      }
      case "day_vote": {
        const err = this.engine.submitDayVote(playerId, msg.targetSeatIndex);
        if (err) {
          this.sendTo(playerId, { type: "error", code: err, message: err });
        } else {
          const st = this.engine.state;
          const { submitted, eligible } = dayVoteProgress(st.seats, st.dayVoteLocked);
          if (
            st.phase === "day" &&
            st.dayVoteOpen &&
            eligible > 0 &&
            submitted >= eligible
          ) {
            st.phaseEndsAtMs = Date.now();
            this.onTimerTick();
          } else {
            this.broadcast();
          }
        }
        break;
      }
      case "witch_hunter_vote": {
        const err = this.engine.submitWitchHunterVote(playerId, msg.targetSeatIndex);
        if (err) {
          this.sendTo(playerId, { type: "error", code: err, message: err });
        } else {
          this.broadcast();
        }
        break;
      }
      case "hag_cast_out": {
        const err = this.engine.submitHagCastOut(playerId, msg.targetSeatIndex);
        if (err) {
          this.sendTo(playerId, { type: "error", code: err, message: err });
        } else {
          this.broadcast();
        }
        break;
      }
      case "ability_arm": {
        const err = this.engine.logAbilityArm(playerId);
        if (err) {
          this.sendTo(playerId, { type: "error", code: err, message: err });
        } else {
          this.sendTo(playerId, this.buildPrivate(playerId));
        }
        break;
      }
      case "chat": {
        const parsed = validateChatText(msg.text);
        if (!parsed.ok) {
          this.sendTo(playerId, {
            type: "error",
            code: parsed.code === "moderated" ? "moderated_chat" : "invalid_chat",
            message:
              parsed.code === "moderated"
                ? "Message blocked by sanctum moderation."
                : "Message is empty or too long.",
          });
          break;
        }
        const chatErr = this.broadcastChatLine(playerId, parsed.text);
        if (chatErr) {
          this.sendTo(playerId, {
            type: "error",
            code: chatErr,
            message:
              chatErr === "night_chat_muted"
                ? "The sanctum is silent — bow your heads."
                : chatErr === "night_coven_listen_only"
                  ? "Only the Witches may whisper — you can read their messages."
                  : chatErr,
          });
        }
        break;
      }
      case "profile_update": {
        const nameParsed = validateDisplayName(msg.displayName);
        if (!nameParsed.ok) {
          this.sendTo(playerId, {
            type: "error",
            code: "invalid_display_name",
            message: nameParsed.code,
          });
          break;
        }
        if (this.engine.setDisplayName(playerId, nameParsed.name)) {
          this.broadcast();
        }
        break;
      }
      case "leave_match": {
        const conn = this.connections.get(playerId);
        if (conn) {
          this.handleDisconnect(playerId, conn.ws);
        }
        break;
      }
      default:
        this.sendTo(playerId, { type: "error", code: "unknown", message: "Unknown message type" });
    }
  }

  /** When all eligible players submitted or step timer ends */
  private tryAutoAdvanceNightStep(): void {
    if (this.engine.state.phase !== "night") return;
    const { submitted, eligible } = this.engine.covenKillVoteProgress();
    if (eligible > 0 && submitted >= eligible) {
      this.engine.endNight();
    }
  }

  private purgeLobbyGhostSeats(): void {
    if (this.engine.state.phase !== "lobby") {
      this.lobbyGhostSince.clear();
      return;
    }
    const now = Date.now();
    let changed = false;
    for (const seat of this.engine.state.seats) {
      const pid = seat.playerId;
      if (!pid || isDevBotPlayerId(pid)) continue;
      if (this.connections.has(pid)) {
        this.lobbyGhostSince.delete(pid);
        continue;
      }
      const since = this.lobbyGhostSince.get(pid) ?? now;
      if (!this.lobbyGhostSince.has(pid)) {
        this.lobbyGhostSince.set(pid, since);
      }
      if (now - since >= LOBBY_SEAT_GHOST_MS) {
        this.lobbyGhostSince.delete(pid);
        if (this.engine.playerDeparted(pid)) {
          changed = true;
        }
      }
    }
    if (changed) {
      this.broadcast();
    }
  }

  private onTimerTick(): void {
    this.purgeLobbyGhostSeats();

    if (this.engine.state.phaseTimerPaused) return;

    const ends = this.engine.state.phaseEndsAtMs;
    if (ends === null || Date.now() < ends) return;

    if (this.engine.state.phase === "night") {
      this.engine.endNight();
    } else if (this.engine.state.phase === "day") {
      const st = this.engine.state;
      if (st.introDayActive) {
        this.engine.endIntroDay();
      } else if (st.dayVoteOpen) {
        this.engine.resolveDayVote();
      } else if (st.hagCastOpen) {
        if (st.hagCastTarget === undefined) {
          st.hagCastTarget = null;
        }
        this.engine.resolveHagCastOut();
      }
    }
    this.broadcast();
  }

  private verifyJoinAuth(
    connectionPlayerId: string,
    msg: Extract<ClientMessage, { type: "join" }>
  ):
    | { ok: true; playerId: string; seatIndex: number | null }
    | { ok: false; code: string; message: string } {
    const lobbyId = this.engine.state.matchId;
    if (this.auth.allowLegacyQueryJoin && msg.playerToken === connectionPlayerId) {
      return { ok: true, playerId: connectionPlayerId, seatIndex: null };
    }
    const verified = verifyJoinToken(msg.playerToken, this.auth.joinSecret);
    if (!verified.ok) {
      return { ok: false, code: "invalid_token", message: `Invalid join token (${verified.reason})` };
    }
    const claims: JoinClaims = verified.claims;
    if (claims.lobbyId !== lobbyId) {
      return { ok: false, code: "lobby_mismatch", message: "Token is for a different lobby" };
    }
    if (claims.playerId !== connectionPlayerId) {
      return {
        ok: false,
        code: "player_mismatch",
        message: "WebSocket playerId does not match token",
      };
    }
    return { ok: true, playerId: claims.playerId, seatIndex: claims.seatIndex ?? null };
  }

  private buildPublic(): PublicEnvelope {
    const st = this.engine.state;
    const phase = st.phase;
    return {
      type: "state_snapshot",
      matchId: st.matchId,
      phase,
      round: st.round,
      voteDayNumber: st.voteDayNumber,
      nightNumber: st.nightNumber,
      nightStepId: this.engine.currentNightStep()?.id ?? null,
      seats: this.engine.toPublicSeats(),
      cantorLog: [...st.cantorLog],
      winner: st.winner,
      lobby: {
        fillCount: st.seats.filter((s) => s.playerId !== null).length,
        readyCount: st.seats.filter((s) => s.ready).length,
        required: LOBBY_SIZE,
        semiOpenHint: SEMI_OPEN_LOBBY_HINT,
      },
      day: {
        subphase:
          phase === "day"
            ? st.introDayActive
              ? "discussion"
              : st.dayVoteOpen
                ? "vote"
                : st.hagCastOpen
                  ? "hag_cast"
                  : null
            : null,
        discussionEndsAtMs:
          phase === "day" && st.introDayActive ? st.phaseEndsAtMs : null,
        voteEndsAtMs: phase === "day" && st.dayVoteOpen ? st.phaseEndsAtMs : null,
        votesSubmitted: dayVoteProgress(st.seats, st.dayVoteLocked).submitted,
        votesEligible: dayVoteProgress(st.seats, st.dayVoteLocked).eligible,
        lastVoteTally: st.lastVoteTally,
        witchHunterVoteOpen:
          phase === "day" &&
          st.dayVoteOpen &&
          st.voteDayNumber >= 2 &&
          !st.witchHunterVoteUsed &&
          st.seats.some((s) => s.alive && s.roleId === "witchfinder" && s.playerId),
        hagCastOpen: phase === "day" && st.hagCastOpen,
        hagCastEndsAtMs: phase === "day" && st.hagCastOpen ? st.phaseEndsAtMs : null,
      },
      night: (() => {
        const prog = this.engine.covenKillVoteProgress();
        const covenKillActive =
          phase === "night" &&
          this.engine.state.seats.some((s) => s.alive && s.roleId && factionOf(s.roleId) === "coven");
        return {
          covenKillActive,
          covenVotesSubmitted: prog.submitted,
          covenVotesEligible: prog.eligible,
          stepEndsAtMs: phase === "night" ? st.phaseEndsAtMs : null,
        };
      })(),
    };
  }

  private buildPrivate(playerId: string): PrivateEnvelope {
    const seat = this.engine.state.seats.find((s) => s.playerId === playerId);
    const cur = this.engine.currentNightStep();
    let legalTargets: number[] = [];
    let canPass = false;
    if (seat && seat.alive && seat.roleId && cur) {
      const { step } = cur;
      if (step.kind === "role_wake" && step.roleId === seat.roleId) {
        legalTargets = legalTargetsForRole(
          this.engine.state.seats,
          seat.seatIndex,
          seat.roleId
        );
        canPass = step.roleId !== "constable";
      } else if (
        (step.kind === "coven_kill" || step.kind === "coven_meet") &&
        seat.roleId &&
        factionOf(seat.roleId) === "coven"
      ) {
        legalTargets =
          step.kind === "coven_kill"
            ? legalCovenKillTargets(this.engine.state.seats)
            : [];
        canPass = false;
      }
    }
    const seerResult =
      seat && seat.roleId === "seer"
        ? (this.engine.state.pendingSeerResults.get(seat.seatIndex) ?? null)
        : null;
    const ministerNote =
      seat && seat.roleId === "constable"
        ? (this.engine.state.pendingMinisterNotes.get(seat.seatIndex) ?? null)
        : null;
    const confessorResults = this.engine.state.pendingConfessorResults;
    const confessorReveals = this.engine.state.pendingConfessorReveals;
    const confessorHint =
      seat && seat.roleId === "confessor" && confessorResults
        ? (confessorResults.get(seat.seatIndex) ?? null)
        : null;
    const confessorReveal =
      seat !== undefined && confessorReveals
        ? (confessorReveals.get(seat.seatIndex) ?? null)
        : null;

    const engSt = this.engine.state;
    const voteLocked = seat !== undefined && engSt.dayVoteLocked.has(seat.seatIndex);
    const myVoteTarget =
      seat !== undefined ? (engSt.dayVotes.get(seat.seatIndex) ?? null) : null;
    const covenKillVoteLocked =
      seat !== undefined && engSt.covenKillVoteLocked.has(seat.seatIndex);
    const myCovenKillTarget =
      seat !== undefined && covenKillVoteLocked
        ? (engSt.nightActions.covenVotes.get(seat.seatIndex) ?? null)
        : null;

    const voteAbility =
      seat !== undefined
        ? this.engine.abilityPanelStateForSeat(seat.seatIndex)
        : {
            panelVisible: false,
            portraitsGreyed: false,
            circleVote: {
              active: false,
              locked: true,
              myTarget: null,
              legalTargets: [],
            },
            ability: {
              showButton: false,
              label: "Ability",
              description: "",
              available: false,
              exhausted: true,
              submitted: false,
              legalTargets: [],
              canPass: false,
              passLabel: null,
              submit: null,
              myTarget: null,
            },
          };

    return {
      type: "private_state",
      seatIndex: seat?.seatIndex ?? null,
      alive: seat?.alive ?? false,
      roleId: seat?.roleId ?? null,
      faction: seat?.roleId ? factionOf(seat.roleId) : null,
      teenId: seat?.teenId ?? null,
      day: {
        voteLocked,
        myVoteTarget: voteLocked ? myVoteTarget : null,
        voteSilenced: seat?.voteSilenced ?? false,
        voteBound: seat?.voteBound ?? false,
      },
      night: {
        stepId: cur?.id ?? null,
        legalTargets,
        canPass,
        covenAllySeatIndices: seat
          ? this.engine.covenAllyIndices(seat.seatIndex)
          : [],
        seerResult,
        ministerNote,
        covenKillVoteLocked,
        myCovenKillTarget,
      },
      witchHunter: {
        canTakeShot:
          !!seat?.alive &&
          seat.roleId === "witchfinder" &&
          engSt.phase === "day" &&
          engSt.dayVoteOpen &&
          engSt.voteDayNumber >= 2 &&
          !engSt.witchHunterVoteUsed,
        shotUsed: engSt.witchHunterVoteUsed,
      },
      villageHag: {
        canCastOut:
          !!seat?.alive &&
          seat.roleId === "village_hag" &&
          !engSt.hagCastConsumed &&
          engSt.phase === "day" &&
          engSt.hagCastOpen &&
          engSt.hagCastTarget === undefined,
        castLocked: engSt.hagCastTarget !== undefined,
        castConsumed: engSt.hagCastConsumed,
        legalTargets:
          seat?.alive && seat.roleId === "village_hag"
            ? legalHagCastTargets(engSt.seats, seat.seatIndex)
            : [],
        myCastTarget:
          seat?.roleId === "village_hag" && engSt.hagCastTarget !== undefined
            ? engSt.hagCastTarget
            : null,
      },
      voteAbility,
      playerJournal: seat
        ? this.engine.playerJournalForSeat(seat.seatIndex)
        : [],
      confessor: {
        hintResult: confessorHint,
        revealedConfessor: confessorReveal,
      },
    };
  }

  private seatIsLivingCoven(
    seat: (typeof this.engine.state.seats)[0] | undefined
  ): boolean {
    return Boolean(
      seat?.alive && seat.roleId && factionOf(seat.roleId) === "coven"
    );
  }

  /** Only role_id witch may send in the private coven night channel (+1 coven listens). */
  private seatCanSendWitchNightChat(
    seat: (typeof this.engine.state.seats)[0] | undefined
  ): boolean {
    return Boolean(seat?.alive && seat.roleId === "witch");
  }

  /** @returns error code when send blocked */
  private broadcastChatLine(fromPlayerId: string, text: string): string | null {
    const seat = this.engine.state.seats.find((s) => s.playerId === fromPlayerId);
    if (!seat?.playerId) return null;
    const senderAlive = seat.alive;
    const phase = this.engine.state.phase;
    const senderCoven = this.seatIsLivingCoven(seat);

    if (phase === "night" && senderAlive) {
      if (this.seatCanSendWitchNightChat(seat)) {
        /* allowed */
      } else if (senderCoven) {
        return "night_coven_listen_only";
      } else {
        return "night_chat_muted";
      }
    }

    const senderName =
      seat.displayName?.trim() ||
      fromPlayerId.slice(0, 12) ||
      "Pilgrim";
    const channel =
      !senderAlive
        ? ("graveyard" as const)
        : phase === "night" && this.seatCanSendWitchNightChat(seat)
          ? ("coven" as const)
          : ("lobby" as const);
    const line = {
      type: "chat_line" as const,
      channel,
      lobbyId: this.engine.state.matchId,
      senderName,
      text,
      atMs: Date.now(),
    };
    const payload = JSON.stringify(line);
    for (const conn of this.connections.values()) {
      if (conn.ws.readyState !== WebSocket.OPEN) continue;
      const recipient = this.engine.state.seats.find((s) => s.playerId === conn.playerId);
      if (!recipient?.playerId) continue;
      if (!senderAlive) {
        if (recipient.alive) continue;
        conn.ws.send(payload);
        continue;
      }
      if (phase === "night") {
        if (!this.seatIsLivingCoven(recipient)) continue;
        conn.ws.send(payload);
        continue;
      }
      if (recipient.alive) {
        conn.ws.send(payload);
      }
    }
    return null;
  }

  broadcast(): void {
    const pub = this.buildPublic();
    for (const [playerId, conn] of this.connections) {
      conn.ws.send(JSON.stringify(pub));
      conn.ws.send(JSON.stringify(this.buildPrivate(playerId)));
    }
  }

  sendTo(playerId: string, msg: ServerMessage): void {
    const conn = this.connections.get(playerId);
    if (conn) conn.ws.send(JSON.stringify(msg));
  }
}