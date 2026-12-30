#!/usr/bin/env npx tsx
/**
 * Production / staging network soak: REST, multi-lobby join, lobby WS, universal chat.
 * Usage: WITCH_HUNT_API=http://host:8787 npx tsx packages/server/src/sim/network-check.ts
 */
import WebSocket from "ws";

const API_BASE = (process.env.WITCH_HUNT_API ?? "http://127.0.0.1:8787").replace(
  /\/$/,
  ""
);
const WS_BASE =
  process.env.WITCH_HUNT_WS?.trim() ||
  API_BASE.replace(/^http:\/\//, "ws://").replace(/^https:\/\//, "wss://") + "/ws";

const LOBBY_COUNT = Number(process.env.NETCHECK_LOBBIES ?? 5);
const PLAYERS_PER_LOBBY = Number(process.env.NETCHECK_PLAYERS ?? 4);
const UNIVERSAL_PEERS = Number(process.env.NETCHECK_UNIVERSAL ?? 8);

type StepResult = {
  name: string;
  ok: boolean;
  ms: number;
  detail?: string;
};

const steps: StepResult[] = [];

function record(name: string, ok: boolean, started: number, detail?: string): void {
  steps.push({ name, ok, ms: Date.now() - started, detail });
  const mark = ok ? "ok" : "FAIL";
  console.log(`[${mark}] ${name} (${Date.now() - started}ms)${detail ? ` — ${detail}` : ""}`);
}

async function timedFetch(
  path: string,
  init?: RequestInit
): Promise<{ res: Response; ms: number; json: unknown }> {
  const t0 = Date.now();
  const res = await fetch(`${API_BASE}${path}`, init);
  const json = await res.json().catch(() => ({}));
  return { res, ms: Date.now() - t0, json };
}

function wsOpen(url: string, timeoutMs = 8000): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const t = setTimeout(() => {
      ws.terminate();
      reject(new Error(`ws timeout ${url}`));
    }, timeoutMs);
    ws.once("open", () => {
      clearTimeout(t);
      resolve(ws);
    });
    ws.once("error", (e) => {
      clearTimeout(t);
      reject(e);
    });
  });
}

function waitLobbyWelcome(ws: WebSocket, timeoutMs = 8000): Promise<string> {
  return new Promise((resolve, reject) => {
    const types: string[] = [];
    const t = setTimeout(
      () => reject(new Error(`lobby ws timeout types=${types.join(",")}`)),
      timeoutMs
    );
    ws.on("message", (data) => {
      try {
        const m = JSON.parse(data.toString()) as { type?: string };
        if (m.type) types.push(m.type);
        if (m.type === "error") {
          clearTimeout(t);
          reject(new Error(`ws error: ${data.toString()}`));
          return;
        }
        if (
          m.type === "cantor_line" ||
          m.type === "public_state" ||
          m.type === "private_state"
        ) {
          clearTimeout(t);
          resolve(m.type);
        }
      } catch {
        /* ignore non-json */
      }
    });
  });
}

function lobbyWsUrl(lobbyId: string, playerToken: string, wsUrl?: string): string {
  if (wsUrl) {
    const u = new URL(wsUrl);
    u.searchParams.set("lobbyId", lobbyId);
    u.searchParams.set("playerToken", playerToken);
    return u.toString();
  }
  const u = new URL(WS_BASE);
  u.searchParams.set("lobbyId", lobbyId);
  u.searchParams.set("playerToken", playerToken);
  return u.toString();
}

async function main(): Promise<void> {
  console.log(`Network check → API ${API_BASE} WS ${WS_BASE}`);
  let t0 = Date.now();

  try {
    const health = await timedFetch("/health");
    record(
      "GET /health",
      health.res.ok && (health.json as { ok?: boolean }).ok === true,
      t0,
      JSON.stringify(health.json)
    );
  } catch (e) {
    record("GET /health", false, t0, String(e));
    process.exitCode = 1;
    return;
  }

  t0 = Date.now();
  try {
    const list = await timedFetch("/api/lobbies?limit=32");
    const rows = (list.json as { lobbies?: unknown[] }).lobbies ?? [];
    record("GET /api/lobbies", list.res.ok && Array.isArray(rows), t0, `count=${rows.length}`);
  } catch (e) {
    record("GET /api/lobbies", false, t0, String(e));
  }

  t0 = Date.now();
  let sessionToken: string | undefined;
  try {
    const sess = await timedFetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform: "dev", displayName: "NetCheck" }),
    });
    sessionToken = (sess.json as { sessionToken?: string }).sessionToken;
    record(
      "POST /api/auth/session",
      sess.res.ok && Boolean(sessionToken),
      t0,
      sessionToken ? "token ok" : JSON.stringify(sess.json)
    );
  } catch (e) {
    record("POST /api/auth/session", false, t0, String(e));
  }

  const lobbyIds: string[] = [];
  t0 = Date.now();
  try {
    const creates = await Promise.all(
      Array.from({ length: LOBBY_COUNT }, async (_, i) => {
        const c = await timedFetch("/api/lobbies", { method: "POST" });
        if (!c.res.ok) throw new Error(`create ${i}: ${JSON.stringify(c.json)}`);
        return (c.json as { lobbyId: string }).lobbyId;
      })
    );
    lobbyIds.push(...creates);
    record(`POST /api/lobbies x${LOBBY_COUNT}`, true, t0, lobbyIds[0]);
  } catch (e) {
    record(`POST /api/lobbies x${LOBBY_COUNT}`, false, t0, String(e));
  }

  type Joined = {
    lobbyId: string;
    playerId: string;
    playerToken: string;
    wsUrl?: string;
  };
  const joined: Joined[] = [];

  t0 = Date.now();
  try {
    await Promise.all(
      lobbyIds.flatMap((lobbyId, li) =>
        Array.from({ length: PLAYERS_PER_LOBBY }, async (_, pi) => {
          const name = `L${li}P${pi}`;
          const body: Record<string, string> = { displayName: name };
          if (sessionToken && pi === 0) body.sessionToken = sessionToken;
          const j = await timedFetch(`/api/lobbies/${encodeURIComponent(lobbyId)}/join`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          if (!j.res.ok) throw new Error(`join ${lobbyId}/${name}: ${JSON.stringify(j.json)}`);
          const data = j.json as {
            playerId: string;
            playerToken: string;
            wsUrl?: string;
          };
          joined.push({
            lobbyId,
            playerId: data.playerId,
            playerToken: data.playerToken,
            wsUrl: data.wsUrl,
          });
        })
      )
    );
    record(
      `join ${joined.length} seats across ${lobbyIds.length} lobbies`,
      joined.length === LOBBY_COUNT * PLAYERS_PER_LOBBY,
      t0
    );
  } catch (e) {
    record("lobby joins", false, t0, String(e));
  }

  t0 = Date.now();
  let wsOk = 0;
  let wsFail = 0;
  try {
    const wsResults = await Promise.allSettled(
      joined.map(async (j) => {
        const url = lobbyWsUrl(j.lobbyId, j.playerToken, j.wsUrl);
        const ws = await wsOpen(url);
        await waitLobbyWelcome(ws);
        ws.close();
      })
    );
    for (const r of wsResults) {
      if (r.status === "fulfilled") wsOk++;
      else {
        wsFail++;
        console.warn("lobby ws:", r.reason);
      }
    }
    record(
      `lobby WebSocket x${joined.length}`,
      wsFail === 0 && wsOk === joined.length,
      t0,
      `welcome=${wsOk} bad=${wsFail}`
    );
  } catch (e) {
    record("lobby WebSocket", false, t0, String(e));
  }

  t0 = Date.now();
  try {
    const universalUrls = Array.from({ length: UNIVERSAL_PEERS }, (_, i) => {
      const u = new URL(WS_BASE);
      u.searchParams.set("channel", "universal");
      u.searchParams.set("playerId", `uni-${i}-${Date.now()}`);
      u.searchParams.set("displayName", `Uni${i}`);
      return u.toString();
    });
    const sockets = await Promise.all(universalUrls.map((url) => wsOpen(url)));
    const chatHeard = new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("universal chat not received")), 6000);
      for (const ws of sockets.slice(1)) {
        ws.on("message", (data) => {
          try {
            const m = JSON.parse(data.toString()) as { type?: string; text?: string };
            if (m.type === "chat_line" && m.text?.includes("netcheck-ping")) {
              clearTimeout(t);
              resolve();
            }
          } catch {
            /* ignore */
          }
        });
      }
    });
    sockets[0]!.send(
      JSON.stringify({ type: "chat", text: `netcheck-ping ${Date.now()}` })
    );
    await chatHeard;
    for (const ws of sockets) ws.close();
    record(`universal chat x${UNIVERSAL_PEERS}`, true, t0, "broadcast ok");
  } catch (e) {
    record("universal chat", false, t0, String(e));
  }

  t0 = Date.now();
  try {
    const burst = 40;
    const results = await Promise.all(
      Array.from({ length: burst }, () => timedFetch("/api/lobbies?limit=16"))
    );
    const ok = results.every((r) => r.res.ok);
    const p95 = results.map((r) => r.ms).sort((a, b) => a - b)[Math.floor(burst * 0.95)]!;
    record(`GET /api/lobbies burst x${burst}`, ok, t0, `p95=${p95}ms`);
  } catch (e) {
    record("lobby list burst", false, t0, String(e));
  }

  const failed = steps.filter((s) => !s.ok);
  const report = {
    ok: failed.length === 0,
    apiBase: API_BASE,
    wsBase: WS_BASE,
    at: new Date().toISOString(),
    steps,
  };
  console.log("\n--- summary ---");
  console.log(JSON.stringify(report, null, 2));
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});