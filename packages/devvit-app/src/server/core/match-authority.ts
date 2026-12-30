import type { ClientMessage } from "@witch-hunt/shared";
import {
  LOBBY_SIZE,
  SEMI_OPEN_LOBBY_HINT,
  MatchEngine,
  dayVoteProgress,
  factionOf,
  legalCovenKillTargets,
  legalHagCastTargets,
  legalTargetsForRole,
  validateDisplayName,
} from "@witch-hunt/shared";
import type { MatchPrivateResponse } from "../../shared/api.js";
import { loadMatchEngine, saveMatchEngine } from "./engine-store.js";
import {
  findLobbySeatForUser,
  readLobbyOccupants,
  readLobbySnapshot,
  updateLobbySeatDisplayName,
  vacateLobbySeat,
} from "./lobby-store.js";
import {
  clearLobbyPresence,
  lobbySeatGhostMs,
  readLobbyPresence,
  shouldVacateLobbySeat,
  touchLobbyPresence,
} from "./lobby-presence.js";
import { broadcastMatchState } from "./realtime-lobby.js";
import { applyClientMessageOnEngine } from "./match-client-actions.js";

const DEVVIT_DECK_VERSION = "v3" as const;
const TIMER_TICK_CAP = 12;
const CANTOR_LOG_TAIL = 40;

export const matchEngineConfig = {
  deckVersion: DEVVIT_DECK_VERSION,
};

/** Advance expired phase timers (serverless — call on read / mutations). */
export function advanceEngineTimers(
  engine: MatchEngine,
  nowMs = Date.now(),
  maxTicks = TIMER_TICK_CAP
): boolean {
  if (engine.state.phaseTimerPaused) return false;
  let changed = false;
  for (let i = 0; i < maxTicks; i++) {
    const ends = engine.state.phaseEndsAtMs;
    if (ends === null || nowMs < ends) break;

    const phase = engine.state.phase;
    if (phase === "night") {
      engine.endNight();
      changed = true;
    } else if (phase === "day") {
      const st = engine.state;
      if (st.introDayActive) {
        engine.endIntroDay();
        changed = true;
      } else if (st.dayVoteOpen) {
        engine.resolveDayVote();
        changed = true;
      } else if (st.hagCastOpen) {
        if (st.hagCastTarget === undefined) {
          st.hagCastTarget = null;
        }
        engine.resolveHagCastOut();
        changed = true;
      } else {
        break;
      }
    } else {
      break;
    }
  }
  return changed;
}

export async function migrateLobbyToEngine(postId: string): Promise<MatchEngine | null> {
  const existing = await loadMatchEngine(postId);
  if (existing) return existing;

  const snapshot = await readLobbySnapshot(postId);
  if (snapshot.seatsFilled < LOBBY_SIZE) return null;

  const occupants = await readLobbyOccupants(postId);
  if (occupants.length < LOBBY_SIZE) return null;

  const engine = new MatchEngine(postId, matchEngineConfig);
  const ordered = [...occupants].sort((a, b) => a.seatIndex - b.seatIndex);
  for (const occ of ordered) {
    const idx = engine.join(occ.userId, occ.displayName);
    if (idx === null) return null;
  }
  if (engine.state.phase === "lobby") {
    engine.forceDeal();
  }

  await saveMatchEngine(postId, engine);
  return engine;
}

export async function getEngineWithTimerAdvance(
  postId: string,
  options?: { broadcastOnTick?: boolean }
): Promise<MatchEngine | null> {
  const engine = await loadMatchEngine(postId);
  if (!engine) return null;
  const changed = advanceEngineTimers(engine);
  if (changed) {
    await saveMatchEngine(postId, engine);
    if (options?.broadcastOnTick) {
      await broadcastMatchState(postId);
    }
  }
  return engine;
}

export async function mutateEngine(
  postId: string,
  mutate: (engine: MatchEngine) => boolean | void
): Promise<{ engine: MatchEngine | null; ok: boolean; message?: string }> {
  let engine = await loadMatchEngine(postId);
  if (!engine) {
    engine = await migrateLobbyToEngine(postId);
  }
  if (!engine) {
    return { engine: null, ok: false, message: "No active match" };
  }
  const result = mutate(engine);
  advanceEngineTimers(engine);
  await saveMatchEngine(postId, engine);
  await broadcastMatchState(postId);
  if (result === false) {
    return { engine, ok: false, message: "Action rejected" };
  }
  return { engine, ok: true };
}

export function cantorLogTail(engine: MatchEngine): string[] {
  const log = engine.state.cantorLog;
  if (log.length <= CANTOR_LOG_TAIL) return [...log];
  return log.slice(-CANTOR_LOG_TAIL);
}

export function buildDayPublic(engine: MatchEngine) {
  const st = engine.state;
  const phase = st.phase;
  const voteProg = dayVoteProgress(st.seats, st.dayVoteLocked);
  return {
    subphase:
      phase === "day"
        ? st.introDayActive
          ? ("discussion" as const)
          : st.dayVoteOpen
            ? ("vote" as const)
            : st.hagCastOpen
              ? ("hag_cast" as const)
              : null
        : null,
    discussionEndsAtMs:
      phase === "day" && st.introDayActive ? st.phaseEndsAtMs : null,
    voteEndsAtMs: phase === "day" && st.dayVoteOpen ? st.phaseEndsAtMs : null,
    votesSubmitted: voteProg.submitted,
    votesEligible: voteProg.eligible,
    lastVoteTally: st.lastVoteTally,
    witchHunterVoteOpen:
      phase === "day" &&
      st.dayVoteOpen &&
      st.voteDayNumber >= 2 &&
      !st.witchHunterVoteUsed &&
      st.seats.some((s) => s.alive && s.roleId === "witchfinder" && s.playerId),
    hagCastOpen: phase === "day" && st.hagCastOpen,
    hagCastEndsAtMs: phase === "day" && st.hagCastOpen ? st.phaseEndsAtMs : null,
  };
}

export function buildNightPublic(engine: MatchEngine) {
  const st = engine.state;
  const phase = st.phase;
  const prog = engine.covenKillVoteProgress();
  const covenKillActive =
    phase === "night" &&
    st.seats.some((s) => s.alive && s.roleId && factionOf(s.roleId) === "coven");
  return {
    covenKillActive,
    covenVotesSubmitted: prog.submitted,
    covenVotesEligible: prog.eligible,
    stepEndsAtMs: phase === "night" ? st.phaseEndsAtMs : null,
  };
}

export function buildLobbyMeta(engine: MatchEngine) {
  const st = engine.state;
  return {
    fillCount: st.seats.filter((s) => s.playerId !== null).length,
    readyCount: st.seats.filter((s) => s.ready).length,
    required: LOBBY_SIZE,
    semiOpenHint: SEMI_OPEN_LOBBY_HINT,
  };
}

export function buildPrivateStateForUser(engine: MatchEngine, userId: string) {
  const seat = engine.seatByPlayer(userId);
  const cur = engine.currentNightStep();
  let legalTargets: number[] = [];
  let canPass = false;
  if (seat && seat.alive && seat.roleId && cur) {
    const { step } = cur;
    if (step.kind === "role_wake" && step.roleId === seat.roleId) {
      legalTargets = legalTargetsForRole(engine.state.seats, seat.seatIndex, seat.roleId);
      canPass = step.roleId !== "constable";
    } else if (
      (step.kind === "coven_kill" || step.kind === "coven_meet") &&
      seat.roleId &&
      factionOf(seat.roleId) === "coven"
    ) {
      legalTargets =
        step.kind === "coven_kill" ? legalCovenKillTargets(engine.state.seats) : [];
      canPass = false;
    }
  }

  const engSt = engine.state;
  const voteLocked = seat !== undefined && engSt.dayVoteLocked.has(seat.seatIndex);
  const myVoteTarget =
    seat !== undefined ? (engSt.dayVotes.get(seat.seatIndex) ?? null) : null;
  const covenKillVoteLocked =
    seat !== undefined && engSt.covenKillVoteLocked.has(seat.seatIndex);
  const myCovenKillTarget =
    seat !== undefined && covenKillVoteLocked
      ? (engSt.nightActions.covenVotes.get(seat.seatIndex) ?? null)
      : null;

  const seerResult =
    seat && seat.roleId === "seer"
      ? (engSt.pendingSeerResults.get(seat.seatIndex) ?? null)
      : null;
  const ministerNote =
    seat && seat.roleId === "constable"
      ? (engSt.pendingMinisterNotes.get(seat.seatIndex) ?? null)
      : null;

  const voteAbility =
    seat !== undefined
      ? engine.abilityPanelStateForSeat(seat.seatIndex)
      : null;

  const confessorHint =
    seat && seat.roleId === "confessor"
      ? (engSt.pendingConfessorResults.get(seat.seatIndex) ?? null)
      : null;
  const confessorReveal =
    seat !== undefined
      ? (engSt.pendingConfessorReveals.get(seat.seatIndex) ?? null)
      : null;

  return {
    type: "private_state" as const,
    postId: engSt.matchId,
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
      covenAllySeatIndices: seat ? engine.covenAllyIndices(seat.seatIndex) : [],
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
    playerJournal: seat ? engine.playerJournalForSeat(seat.seatIndex) : [],
    confessor: {
      hintResult: confessorHint,
      revealedConfessor: confessorReveal,
    },
  };
}

/** Create MatchEngine in Redis when the lobby reaches 8/8 (idempotent). */
export async function trySealLobby(postId: string): Promise<void> {
  await migrateLobbyToEngine(postId);
}

export function toMatchPrivateResponse(
  postId: string,
  priv: ReturnType<typeof buildPrivateStateForUser>
): MatchPrivateResponse {
  return {
    type: "match_private",
    postId,
    seatIndex: priv.seatIndex,
    alive: priv.alive,
    roleId: priv.roleId,
    faction: priv.faction,
    teenId: priv.teenId,
    day: priv.day,
    night: priv.night,
    witchHunter: priv.witchHunter,
    villageHag: priv.villageHag,
    voteAbility: priv.voteAbility,
    playerJournal: priv.playerJournal,
    confessor: priv.confessor,
  };
}

export async function runMatchAction(
  postId: string,
  userId: string,
  msg: ClientMessage
): Promise<{
  ok: boolean;
  code?: string;
  message?: string;
  engine: MatchEngine | null;
  privateRefresh?: boolean;
}> {
  let engine = await loadMatchEngine(postId);
  if (!engine) {
    engine = await migrateLobbyToEngine(postId);
  }
  if (!engine) {
    return { ok: false, code: "no_match", message: "No active match", engine: null };
  }

  const applied = applyClientMessageOnEngine(engine, userId, msg);
  if (!applied.ok) {
    return {
      ok: false,
      code: applied.code,
      message: applied.message,
      engine,
    };
  }

  advanceEngineTimers(engine);
  await saveMatchEngine(postId, engine);
  await broadcastMatchState(postId);
  return { ok: true, engine, privateRefresh: applied.privateRefresh };
}

/** Drop Redis / engine lobby seats with no recent heartbeat (HTTP parity with WS ghost vacate). */
export async function purgeLobbyGhostSeats(postId: string): Promise<boolean> {
  const ghostMs = lobbySeatGhostMs();
  const now = Date.now();
  const occupants = await readLobbyOccupants(postId);
  const ghosts: string[] = [];
  for (const occ of occupants) {
    const lastSeen = await readLobbyPresence(postId, occ.userId);
    if (shouldVacateLobbySeat(lastSeen, now, ghostMs)) {
      ghosts.push(occ.userId);
    }
  }
  if (ghosts.length === 0) return false;

  let engine = await loadMatchEngine(postId);
  const inEngineLobby = engine?.state.phase === "lobby";
  let engineMutated = false;

  for (const userId of ghosts) {
    await vacateLobbySeat(postId, userId);
    await clearLobbyPresence(postId, userId);
    if (inEngineLobby && engine?.seatByPlayer(userId)) {
      if (engine.playerDeparted(userId)) {
        engineMutated = true;
      }
    }
  }

  if (engineMutated && engine) {
    advanceEngineTimers(engine);
    await saveMatchEngine(postId, engine);
  }

  return true;
}

export async function runMatchPresence(
  postId: string,
  userId: string
): Promise<{ ok: boolean }> {
  const seated = await findLobbySeatForUser(postId, userId);
  if (!seated) {
    return { ok: false };
  }
  await touchLobbyPresence(postId, userId);
  return { ok: true };
}

export async function runMatchProfileUpdate(
  postId: string,
  userId: string,
  rawDisplayName: string
): Promise<
  | { ok: true; displayName: string }
  | { ok: false; code: string; message: string }
> {
  const parsed = validateDisplayName(
    typeof rawDisplayName === "string" ? rawDisplayName.trim() : ""
  );
  if (!parsed.ok) {
    return { ok: false, code: parsed.code, message: parsed.code };
  }

  const seated = await findLobbySeatForUser(postId, userId);
  if (!seated) {
    return { ok: false, code: "not_seated", message: "Not in this circle" };
  }

  const updatedRedis = await updateLobbySeatDisplayName(postId, userId, parsed.name);
  if (!updatedRedis) {
    return { ok: false, code: "not_seated", message: "Not in this circle" };
  }

  let engine = await loadMatchEngine(postId);
  if (engine && engine.state.phase === "lobby") {
    engine.setDisplayName(userId, parsed.name);
    advanceEngineTimers(engine);
    await saveMatchEngine(postId, engine);
  }

  await touchLobbyPresence(postId, userId);
  await broadcastMatchState(postId);
  return { ok: true, displayName: parsed.name };
}

export async function runMatchLeave(
  postId: string,
  userId: string
): Promise<{ ok: boolean; message?: string }> {
  await vacateLobbySeat(postId, userId);
  await clearLobbyPresence(postId, userId);

  let engine = await loadMatchEngine(postId);
  if (!engine) {
    await broadcastMatchState(postId);
    return { ok: true };
  }

  if (engine.seatByPlayer(userId)) {
    engine.playerDeparted(userId);
    advanceEngineTimers(engine);
    await saveMatchEngine(postId, engine);
  }

  await broadcastMatchState(postId);
  return { ok: true };
}