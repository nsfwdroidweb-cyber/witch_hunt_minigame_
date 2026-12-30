/**
 * In-process full-match driver: 8 named bots + optional "agent" seat exercise
 * deal → intro day → night/day vote cycles until win or safety cap.
 */
import { TEEN_DISPLAY_NAMES, type TeenId } from "../constants.js";
import { factionOf } from "../win.js";
import { legalHagCastTargets } from "./day.js";
import {
  legalCovenKillTargets,
  legalTargetsForRole,
  seatParticipatesInCovenKillVote,
} from "./night.js";
import { nightActionStepId } from "./night-steps.js";
import { MatchEngine } from "./engine.js";
import type { MatchPhase } from "./types.js";

export type BotSeatProfile = {
  playerId: string;
  displayName: string;
  teenId: TeenId;
  isAgent?: boolean;
};

export type FlowEvent = {
  atStep: number;
  phase: MatchPhase;
  round: number;
  detail: string;
};

export type BotFullGameReport = {
  ok: boolean;
  matchId: string;
  steps: number;
  finalPhase: MatchPhase;
  winner: "pilgrim" | "coven" | "neutral" | null;
  roundsPlayed: number;
  events: FlowEvent[];
  cantorLog: string[];
  rolesByPlayer: Record<string, { roleId: string; faction: string; teenId: string | null }>;
  errors: string[];
  mechanics: string[];
};

const TEEN_ORDER: TeenId[] = [
  "T01",
  "T02",
  "T03",
  "T04",
  "T05",
  "T06",
  "T07",
  "T08",
];

function defaultRoster(): BotSeatProfile[] {
  return TEEN_ORDER.map((teenId, i) => ({
    playerId: i === 0 ? "agent-sky" : `bot-${i}`,
    displayName: i === 0 ? "Agent" : (TEEN_DISPLAY_NAMES[teenId] ?? `Bot ${i}`),
    teenId,
    isAgent: i === 0,
  }));
}

function pickRandom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function pickCovenKillTarget(engine: MatchEngine, rng: () => number): number | null {
  const legal = legalCovenKillTargets(engine.state.seats);
  if (!legal.length) return null;
  return pickRandom(legal, rng);
}

function finishNight(engine: MatchEngine, rng: () => number, errors: string[]): void {
  if (engine.state.phase !== "night") return;
  const r = engine.state.round;
  const killTarget = pickCovenKillTarget(engine, rng);
  for (const seat of engine.state.seats) {
    if (!seat.playerId || !seatParticipatesInCovenKillVote(seat)) continue;
    if (killTarget === null) {
      errors.push("coven_kill: no legal target");
      break;
    }
    const err = engine.submitNightAction(
      seat.playerId,
      nightActionStepId(r, "coven_kill"),
      { kind: "target", seatIndex: killTarget }
    );
    if (err) errors.push(`night_action ${seat.playerId}: ${err}`);
  }

  for (const seat of engine.state.seats) {
    if (!seat.playerId || !seat.alive || !seat.roleId) continue;
    const panel = engine.abilityPanelStateForSeat(seat.seatIndex);
    if (!panel.ability.available || !panel.ability.submit) continue;
    if (panel.ability.submit.kind !== "night_action") continue;
    if (panel.ability.submit.stepId.includes("coven_kill")) continue;

    let action: { kind: "pass" } | { kind: "target"; seatIndex: number } = { kind: "pass" };
    if (seat.roleId === "herbalist" && !engine.state.herbalistSalveUsed) {
      const legal = legalTargetsForRole(engine.state.seats, seat.seatIndex, "herbalist");
      if (legal.length) action = { kind: "target", seatIndex: pickRandom(legal, rng) };
    } else if (seat.roleId === "seer" && !engine.state.seerInvestigationUsed) {
      const legal = legalTargetsForRole(engine.state.seats, seat.seatIndex, "seer");
      if (legal.length) action = { kind: "target", seatIndex: pickRandom(legal, rng) };
    } else if (seat.roleId === "constable" && !engine.state.ministerAccusationUsed) {
      const legal = legalTargetsForRole(engine.state.seats, seat.seatIndex, "constable");
      const covenSeat = engine.state.seats.find(
        (s) =>
          s.alive &&
          s.roleId &&
          factionOf(s.roleId) === "coven" &&
          legal.includes(s.seatIndex)
      );
      const target = covenSeat?.seatIndex ?? legal[0] ?? null;
      if (target !== null) action = { kind: "target", seatIndex: target };
    } else if (seat.roleId === "confessor") {
      const legal = legalTargetsForRole(engine.state.seats, seat.seatIndex, "confessor");
      if (legal.length) action = { kind: "target", seatIndex: pickRandom(legal, rng) };
    }

    const err = engine.submitNightAction(
      seat.playerId,
      panel.ability.submit.stepId,
      action
    );
    if (err) errors.push(`night_action ${seat.playerId}: ${err}`);
  }

  engine.endNight();
}

/** All living voters pile on one target so the match reaches a win in reasonable steps. */
function resolveVoteDay(engine: MatchEngine, errors: string[]): void {
  const living = engine.state.seats.filter((s) => s.alive && s.playerId);
  if (living.length === 0) return;

  const covenSeats = living.filter(
    (s) => s.roleId && factionOf(s.roleId) === "coven"
  );
  const focal =
    covenSeats[(engine.state.round - 1) % Math.max(covenSeats.length, 1)] ??
    living[(engine.state.round - 1) % living.length]!;
  for (const seat of living) {
    let target = focal.seatIndex;
    if (target === seat.seatIndex) {
      const alt = living.find((s) => s.seatIndex !== seat.seatIndex);
      target = alt?.seatIndex ?? target;
    }
    const err = engine.submitDayVote(seat.playerId!, target);
    if (err) errors.push(`day_vote ${seat.playerId}: ${err}`);
  }
  engine.resolveDayVote();
  if (engine.state.hagCastOpen) {
    const hag = engine.state.seats.find(
      (s) => s.alive && s.roleId === "village_hag" && s.playerId
    );
    if (hag) {
      const legal = legalHagCastTargets(engine.state.seats, hag.seatIndex);
      const target =
        legal.includes(focal.seatIndex) ? focal.seatIndex : (legal[0] ?? null);
      const err = engine.submitHagCastOut(hag.playerId!, target);
      if (err) errors.push(`hag_cast_out ${hag.playerId}: ${err}`);
    }
  }
}

export function runBotFullGame(options?: {
  matchId?: string;
  rng?: () => number;
  maxSteps?: number;
  roster?: BotSeatProfile[];
}): BotFullGameReport {
  const rng = options?.rng ?? Math.random;
  const maxSteps = options?.maxSteps ?? 400;
  const roster = options?.roster ?? defaultRoster();
  const engine = new MatchEngine(options?.matchId ?? "bot-sim", { instantTimers: true });
  const events: FlowEvent[] = [];
  const errors: string[] = [];
  const mechanics: string[] = [];
  let steps = 0;
  let lastPhase: MatchPhase | null = null;

  const note = (detail: string) => {
    events.push({
      atStep: steps,
      phase: engine.state.phase,
      round: engine.state.round,
      detail,
    });
  };

  for (const bot of roster) {
    const seat = engine.join(bot.playerId, bot.displayName);
    if (seat === null) errors.push(`join failed: ${bot.playerId}`);
  }

  if (options?.rng) {
    engine.forceDeal(options.rng);
  }

  if (engine.state.phase !== "day" || engine.state.dayVoteOpen) {
    errors.push(`expected intro day after deal, got ${engine.state.phase} voteOpen=${engine.state.dayVoteOpen}`);
  } else {
    mechanics.push("8/8 join auto-deals into round 1 intro day (discussion, no vote).");
    note("lobby filled → deal → intro day");
  }

  const rolesByPlayer: BotFullGameReport["rolesByPlayer"] = {};
  for (const s of engine.state.seats) {
    if (!s.playerId || !s.roleId) continue;
    rolesByPlayer[s.playerId] = {
      roleId: s.roleId,
      faction: factionOf(s.roleId),
      teenId: s.teenId,
    };
  }
  mechanics.push(
    `Roles dealt: ${Object.entries(rolesByPlayer)
      .map(([id, r]) => `${id}=${r.roleId}`)
      .join(", ")}`
  );

  while (steps < maxSteps) {
    if (engine.state.phase === "ended") break;
    steps++;
    const { phase, round } = engine.state;
    if (phase !== lastPhase) {
      note(`phase → ${phase}`);
      lastPhase = phase;
    }

    if (phase === "day" && !engine.state.dayVoteOpen) {
      engine.endIntroDay();
      mechanics.push(`Round ${round}: intro day ended → night`);
      continue;
    }

    if (phase === "night") {
      finishNight(engine, rng, errors);
      if (engine.state.phase === "dawn") note("night resolved → dawn");
      if (engine.state.phase === "day" && engine.state.dayVoteOpen) {
        const voted = engine.state.cantorLog.includes("VOTE THE WITCH!");
        if (voted) mechanics.push(`Round ${engine.state.round}: vote day opened with cantor "VOTE THE WITCH!"`);
        else errors.push("vote day missing cantor line VOTE THE WITCH!");
        note("→ vote day");
      }
      continue;
    }

    if (
      phase === "day" &&
      (engine.state.dayVoteOpen || engine.state.hagCastOpen)
    ) {
      if (engine.state.dayVoteOpen) {
        resolveVoteDay(engine, errors);
        mechanics.push(`Round ${engine.state.round}: day vote resolved`);
      }
      if (engine.state.hagCastOpen) {
        const hag = engine.state.seats.find(
          (s) => s.alive && s.roleId === "village_hag" && s.playerId
        );
        if (hag) {
          const legal = legalHagCastTargets(engine.state.seats, hag.seatIndex);
          const living = engine.state.seats.filter((s) => s.alive && s.playerId);
          const focal = living[(engine.state.round - 1) % living.length]!;
          const target = legal.includes(focal.seatIndex)
            ? focal.seatIndex
            : (legal[0] ?? null);
          const err = engine.submitHagCastOut(hag.playerId!, target);
          if (err) errors.push(`hag_cast_out ${hag.playerId}: ${err}`);
        }
        mechanics.push(`Round ${engine.state.round}: Village Hag cast resolved`);
      }
      continue;
    }

    if (phase === "deal" || phase === "lobby" || phase === "dawn") {
      errors.push(`stuck in unexpected phase ${phase} at step ${steps}`);
      break;
    }
  }

  if (engine.state.phase !== "ended") {
    errors.push(`simulation cap (${maxSteps} steps) or stall; phase=${engine.state.phase}`);
  } else {
    mechanics.push(`Game ended: ${engine.state.winner?.winner ?? "unknown"} win`);
  }

  return {
    ok: errors.length === 0 && engine.state.phase === "ended",
    matchId: engine.state.matchId,
    steps,
    finalPhase: engine.state.phase,
    winner: engine.state.winner?.winner ?? null,
    roundsPlayed: engine.state.round,
    events,
    cantorLog: [...engine.state.cantorLog],
    rolesByPlayer,
    errors,
    mechanics,
  };
}