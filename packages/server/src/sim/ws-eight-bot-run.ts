#!/usr/bin/env npx tsx
/**
 * End-to-end: REST lobby + 8 WebSocket clients play a full match against a live server.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import type {
  ClientMessage,
  PrivateEnvelope,
  PublicEnvelope,
  ServerMessage,
} from "@witch-hunt/shared";

const API_BASE = process.env.WITCH_HUNT_API ?? "http://127.0.0.1:8787";
const WS_BASE =
  process.env.WITCH_HUNT_WS?.trim() || API_BASE.replace(/^http/, "ws") + "/ws";
const TIMEOUT_MS = 3 * 60 * 1000;
const OUT_PATH =
  process.argv[2] ?? "/opt/cursor/artifacts/ws-bot-game-report.json";

type FlowEvent = {
  atMs: number;
  playerId: string;
  phase: string;
  round: number;
  detail: string;
};

export type WsEightBotReport = {
  ok: boolean;
  matchId: string;
  finalPhase: string;
  winner: "pilgrim" | "coven" | "neutral" | null;
  roundsPlayed: number;
  cantorLog: string[];
  rolesByPlayer: Record<string, { roleId: string; faction: string | null }>;
  errors: string[];
  mechanics: string[];
  events: FlowEvent[];
  timedOut: boolean;
};

type JoinedPlayer = {
  playerId: string;
  displayName: string;
  playerToken: string;
  seatIndex: number;
};

type BotConn = {
  playerId: string;
  displayName: string;
  playerToken: string;
  ws: WebSocket;
  public: PublicEnvelope | null;
  private: PrivateEnvelope | null;
  nightStepsActed: Set<string>;
  voteSubmittedRound: number;
  witchHunterShotRound: number;
};

/** Server rejects these correctly when bots race timers — not soak failures */
const BENIGN_WS_ERROR_CODES = new Set([
  "vote_locked",
  "already_used",
  "wrong_phase",
  "wrong_step",
  "moderated_chat",
  "illegal_target",
  "not_eligible",
]);

function pickRandom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function focalVoteTarget(pub: PublicEnvelope): number | null {
  const living = pub.seats.filter((s) => s.alive && s.playerId);
  if (living.length === 0) return null;
  return living[(pub.round - 1) % living.length]!.seatIndex;
}

async function apiPost<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `${res.status} ${res.statusText}`);
  return data;
}

function wsUrlFor(lobbyId: string, playerToken: string): string {
  const u = new URL(WS_BASE);
  u.searchParams.set("lobbyId", lobbyId);
  u.searchParams.set("playerToken", playerToken);
  return u.toString();
}

function send(ws: WebSocket, msg: ClientMessage): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

function coordinatedCovenKillTarget(
  pub: PublicEnvelope,
  legalTargets: number[]
): number | null {
  if (!legalTargets.length) return null;
  return legalTargets[(pub.round - 1) % legalTargets.length]!;
}

function tryNightAction(bot: BotConn, rng: () => number): void {
  const pub = bot.public;
  const priv = bot.private;
  if (!pub || !priv || pub.phase !== "night") return;
  const stepId = priv.night.stepId;
  if (!stepId || stepId !== pub.nightStepId) return;
  if (priv.night.covenKillVoteLocked) return;
  if (!priv.roleId) return;

  const covenKill = pub.night?.covenKillActive === true;
  if (!covenKill && bot.nightStepsActed.has(stepId)) return;

  if (covenKill && priv.roleId === "witch") {
    const target = coordinatedCovenKillTarget(pub, priv.night.legalTargets);
    if (target === null) return;
    send(bot.ws, {
      type: "night_action",
      stepId,
      action: { kind: "target", seatIndex: target },
    });
    return;
  }

  let action: ClientMessage & { type: "night_action" } = {
    type: "night_action",
    stepId,
    action: { kind: "pass" },
  };

  if (priv.night.legalTargets.length > 0) {
    if (priv.roleId === "herbalist") {
      if (rng() > 0.35) {
        action = {
          type: "night_action",
          stepId,
          action: { kind: "target", seatIndex: pickRandom(priv.night.legalTargets, rng) },
        };
      }
    } else if (priv.roleId === "seer" || priv.roleId === "confessor") {
      action = {
        type: "night_action",
        stepId,
        action: { kind: "target", seatIndex: pickRandom(priv.night.legalTargets, rng) },
      };
    } else if (priv.roleId === "constable") {
      action = {
        type: "night_action",
        stepId,
        action: { kind: "target", seatIndex: pickRandom(priv.night.legalTargets, rng) },
      };
    }
  } else if (priv.night.canPass) {
    action = { type: "night_action", stepId, action: { kind: "pass" } };
  } else {
    return;
  }

  bot.nightStepsActed.add(stepId);
  send(bot.ws, action);
}

function tryDayVote(bot: BotConn): void {
  const pub = bot.public;
  const priv = bot.private;
  if (!pub || !priv || pub.phase !== "day" || pub.day.subphase !== "vote") return;
  if (priv.day.voteLocked || bot.voteSubmittedRound === pub.round) return;
  const seat = pub.seats.find((s) => s.playerId === bot.playerId);
  if (!seat?.alive) return;

  const focal = focalVoteTarget(pub);
  if (focal === null) return;
  let target = focal;
  if (target === seat.seatIndex) {
    const living = pub.seats.filter((s) => s.alive && s.playerId);
    const alt = living.find((s) => s.seatIndex !== seat.seatIndex);
    target = alt?.seatIndex ?? target;
  }

  bot.voteSubmittedRound = pub.round;
  send(bot.ws, { type: "day_vote", targetSeatIndex: target });
}

function tryHagCastOut(bot: BotConn, rng: () => number): void {
  const pub = bot.public;
  const priv = bot.private;
  if (!pub || pub.phase !== "day" || pub.day.subphase !== "hag_cast") return;
  if (!priv?.villageHag?.canCastOut || priv.roleId !== "village_hag") return;
  const seat = pub.seats.find((s) => s.playerId === bot.playerId);
  if (!seat?.alive) return;
  const legal = priv.villageHag.legalTargets;
  const target =
    legal.length > 0 ? legal[Math.floor(rng() * legal.length)]! : null;
  send(bot.ws, { type: "hag_cast_out", targetSeatIndex: target });
}

function tryWitchHunterShot(bot: BotConn, rng: () => number): void {
  const pub = bot.public;
  const priv = bot.private;
  if (!pub || pub.phase !== "day" || pub.day.subphase !== "vote") return;
  if (!priv?.witchHunter?.canTakeShot || priv.roleId !== "witchfinder") return;
  if (bot.witchHunterShotRound === pub.round) return;
  const seat = pub.seats.find((s) => s.playerId === bot.playerId);
  if (!seat?.alive) return;
  const living = pub.seats.filter((s) => s.alive && s.seatIndex !== seat.seatIndex);
  if (!living.length) return;
  bot.witchHunterShotRound = pub.round;
  send(bot.ws, {
    type: "witch_hunter_vote",
    targetSeatIndex: pickRandom(living, rng).seatIndex,
  });
}

function handleServerMsg(
  bot: BotConn,
  msg: ServerMessage,
  errors: string[],
  events: FlowEvent[],
  rng: () => number,
  flags: { moderatedChatSeen: boolean }
): void {
  if (msg.type === "error") {
    if (msg.code === "moderated_chat") {
      flags.moderatedChatSeen = true;
      return;
    }
    if (BENIGN_WS_ERROR_CODES.has(msg.code)) return;
    errors.push(`${bot.playerId}: ${msg.code} — ${msg.message}`);
    return;
  }
  if (msg.type === "state_snapshot") {
    const prevPhase = bot.public?.phase;
    bot.public = msg;
    if (prevPhase !== msg.phase) {
      events.push({
        atMs: Date.now(),
        playerId: bot.playerId,
        phase: msg.phase,
        round: msg.round,
        detail: `phase → ${msg.phase}`,
      });
      if (msg.phase !== "night") {
        bot.nightStepsActed.clear();
      }
    }
    tryNightAction(bot, rng);
    tryDayVote(bot);
    tryWitchHunterShot(bot, rng);
    tryHagCastOut(bot, rng);
  } else if (msg.type === "private_state") {
    bot.private = msg;
    const pub = bot.public;
    if (pub?.phase === "night") {
      tryNightAction(bot, rng);
    }
    if (pub?.phase === "day" && pub.day.subphase === "vote") {
      tryDayVote(bot);
      tryWitchHunterShot(bot, rng);
    }
    if (pub?.phase === "day" && pub.day.subphase === "hag_cast") {
      tryHagCastOut(bot, rng);
    }
  }
}

function connectBot(
  lobbyId: string,
  joined: JoinedPlayer,
  errors: string[],
  events: FlowEvent[],
  rng: () => number,
  flags: { moderatedChatSeen: boolean }
): Promise<BotConn> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrlFor(lobbyId, joined.playerToken));
    const bot: BotConn = {
      ...joined,
      ws,
      public: null,
      private: null,
      nightStepsActed: new Set(),
      voteSubmittedRound: -1,
      witchHunterShotRound: -1,
    };

    ws.on("open", () => {
      send(ws, {
        type: "join",
        matchId: lobbyId,
        playerToken: joined.playerToken,
        displayName: joined.displayName,
      });
      resolve(bot);
    });
    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString()) as ServerMessage;
        handleServerMsg(bot, msg, errors, events, rng, flags);
      } catch {
        errors.push(`${joined.playerId}: bad_json from server`);
      }
    });
    ws.on("error", (err) => {
      errors.push(`${joined.playerId}: ws error ${String(err)}`);
      reject(err);
    });
  });
}

function waitFor(
  predicate: () => boolean,
  label: string,
  deadlineMs: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tick = () => {
      if (predicate()) {
        clearInterval(iv);
        resolve();
        return;
      }
      if (Date.now() >= deadlineMs) {
        clearInterval(iv);
        reject(new Error(`timeout waiting for ${label}`));
      }
    };
    const iv = setInterval(tick, 100);
    tick();
  });
}

export type RunEightBotOptions = {
  /** Disconnect and leave_match this player after intro day (stress depart) */
  midGameLeavePlayerId?: string;
  /** Test in-match chat moderation */
  testModeratedChat?: boolean;
  timeoutMs?: number;
};

export async function runEightBotMatch(
  options: RunEightBotOptions = {}
): Promise<WsEightBotReport> {
  const started = Date.now();
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;
  const deadline = started + timeoutMs;
  const errors: string[] = [];
  const mechanics: string[] = [];
  const events: FlowEvent[] = [];
  const rng = Math.random;
  let midLeaveDone = false;
  const flags = { moderatedChatSeen: false };

  const roster: { playerId: string; displayName: string }[] = [
    { playerId: "agent-sky", displayName: "Agent" },
    ...Array.from({ length: 7 }, (_, i) => ({
      playerId: `bot-${i + 1}`,
      displayName: `bot-${i + 1}`,
    })),
  ];

  const { lobbyId } = await apiPost<{ lobbyId: string }>("/api/lobbies");
  mechanics.push(`Created lobby ${lobbyId}`);

  const joined: JoinedPlayer[] = [];
  for (const seat of roster) {
    const r = await apiPost<{
      lobbyId: string;
      playerId: string;
      playerToken: string;
      seatIndex: number;
    }>(`/api/lobbies/${encodeURIComponent(lobbyId)}/join`, {
      displayName: seat.displayName,
      playerId: seat.playerId,
    });
    joined.push({
      playerId: r.playerId,
      displayName: seat.displayName,
      playerToken: r.playerToken,
      seatIndex: r.seatIndex,
    });
  }
  mechanics.push("8/8 joined via REST; deal should follow eighth join.");

  const bots: BotConn[] = [];
  for (const j of joined) {
    bots.push(await connectBot(lobbyId, j, errors, events, rng, flags));
  }

  try {
    await waitFor(
      () => {
        const snap = bots[0]?.public;
        return (
          snap?.phase === "day" &&
          snap.day.subphase === "discussion" &&
          snap.round === 1
        );
      },
      "intro day after deal",
      deadline
    );
    mechanics.push("Round 1 intro day (discussion, no vote UI) observed on WS.");
  } catch {
    errors.push("never reached intro day (day/discussion) after deal");
  }

  if (options.testModeratedChat) {
    send(bots[0]!.ws, { type: "chat", text: "hello circle" });
    send(bots[0]!.ws, { type: "chat", text: "n1gg4" });
    await new Promise((r) => setTimeout(r, 400));
    if (flags.moderatedChatSeen) {
      mechanics.push("Chat moderation rejected blocked message.");
    } else {
      errors.push("expected moderated_chat error for profanity test");
    }
  }

  if (options.midGameLeavePlayerId) {
    setTimeout(() => {
      const b = bots.find((x) => x.playerId === options.midGameLeavePlayerId);
      if (!b || midLeaveDone) return;
      const snap = b.public;
      if (!snap || snap.phase === "ended" || snap.phase === "lobby") return;
      midLeaveDone = true;
      send(b.ws, { type: "leave_match" });
      b.ws.close();
      mechanics.push(
        `Mid-game leave: ${b.playerId} during ${snap.phase} round ${snap.round}`
      );
    }, 12_000);
  }

  let timedOut = false;
  while (Date.now() < deadline) {
    const snap = bots[0]?.public;
    if (snap?.phase === "ended") break;
    await new Promise((r) => setTimeout(r, 250));
  }

  const snap = bots[0]?.public;
  if (snap?.phase !== "ended") {
    timedOut = true;
    errors.push(`timeout after ${TIMEOUT_MS}ms; phase=${snap?.phase ?? "unknown"}`);
  }

  const rolesByPlayer: WsEightBotReport["rolesByPlayer"] = {};
  for (const b of bots) {
    if (b.private?.roleId) {
      rolesByPlayer[b.playerId] = {
        roleId: b.private.roleId,
        faction: b.private.faction,
      };
    }
  }
  if (Object.keys(rolesByPlayer).length === 8) {
    mechanics.push(
      `Roles dealt: ${Object.entries(rolesByPlayer)
        .map(([id, r]) => `${id}=${r.roleId}`)
        .join(", ")}`
    );
  } else {
    errors.push(`expected 8 private roles, got ${Object.keys(rolesByPlayer).length}`);
  }

  const cantorLog = snap?.cantorLog ?? bots.find((b) => b.public)?.public?.cantorLog ?? [];
  if (cantorLog.some((l) => l.includes("VOTE THE WITCH"))) {
    mechanics.push('Vote day cantor line "VOTE THE WITCH!" present.');
  } else {
    errors.push('missing cantor line VOTE THE WITCH!');
  }

  if (snap?.winner) {
    mechanics.push(`Game ended: ${snap.winner.winner} win`);
  }

  for (const b of bots) b.ws.close();

  const report: WsEightBotReport = {
    ok: errors.length === 0 && snap?.phase === "ended",
    matchId: lobbyId,
    finalPhase: snap?.phase ?? "unknown",
    winner: snap?.winner?.winner ?? null,
    roundsPlayed: snap?.round ?? 0,
    cantorLog: [...cantorLog],
    rolesByPlayer,
    errors,
    mechanics,
    events,
    timedOut,
  };

  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, JSON.stringify(report, null, 2));
  return report;
}

async function main(): Promise<WsEightBotReport> {
  return runEightBotMatch({ testModeratedChat: process.env.TEST_CHAT_MOD === "1" });
}

const isDirectRun =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  main()
    .then((report) => {
      console.log("=== WS eight-bot run ===");
      console.log(`ok: ${report.ok}`);
      console.log(`winner: ${report.winner ?? "—"}`);
      console.log(`phase: ${report.finalPhase}, rounds: ${report.roundsPlayed}`);
      console.log(`errors (${report.errors.length}):`, report.errors.join("; ") || "none");
      console.log(`report: ${OUT_PATH}`);
      process.exit(report.ok ? 0 : 1);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}