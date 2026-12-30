import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import type { PlayerToken } from "@witch-hunt/shared";
import { isValidLobbyId, isValidPlayerId } from "@witch-hunt/shared";
import { verifyJoinToken } from "./auth/join-token.js";
import { SessionService } from "./auth/session-service.js";
import { createApiHandler } from "./http/api.js";
import { LobbyService } from "./lobby/lobby-service.js";
import { MatchmakingService } from "./matchmaking/matchmaking-service.js";
import type { MatchRoomAuth } from "./match-room.js";
import { MatchRoom } from "./match-room.js";
import { createRoomRegistry } from "./registry/create-room-registry.js";
import { UniversalChatHub } from "./chat/universal-chat-hub.js";
import { auditCharacterAssets } from "./diagnostics/character-assets.js";
import { applySecurityHeaders, assertProductionSecrets } from "./security/http-security.js";
import { resolveUniversalChatIdentity } from "./security/universal-chat-connect.js";

assertProductionSecrets();

const PORT = Number(process.env.PORT ?? 8787);
const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CLIENT_DIST = path.resolve(SERVER_DIR, "../../client/dist");
const CLIENT_DIST = process.env.CLIENT_DIST ?? DEFAULT_CLIENT_DIST;
const JOIN_TOKEN_SECRET =
  process.env.JOIN_TOKEN_SECRET ?? "dev-join-secret-change-me";
const SESSION_TOKEN_SECRET =
  process.env.SESSION_TOKEN_SECRET ?? JOIN_TOKEN_SECRET;
/** Set for legacy single-room dev (`?matchId=&playerId=` without join API). */
const MATCH_ID_LEGACY = process.env.MATCH_ID ?? null;

const roomAuth: MatchRoomAuth = {
  joinSecret: JOIN_TOKEN_SECRET,
  allowLegacyQueryJoin: Boolean(MATCH_ID_LEGACY),
};

const registry = createRoomRegistry(PORT);
const lobbyService = new LobbyService(
  registry,
  JOIN_TOKEN_SECRET,
  MATCH_ID_LEGACY,
  roomAuth
);
const sessionService = new SessionService(SESSION_TOKEN_SECRET);
const matchmakingService = new MatchmakingService(lobbyService, sessionService);

if (MATCH_ID_LEGACY) {
  lobbyService.ensureLegacyDevLobby();
}
const BROWSER_LOBBY_COUNT = Math.min(
  64,
  Math.max(1, Number(process.env.OPEN_LOBBY_POOL_MIN ?? process.env.OPEN_LOBBY_POOL_SIZE ?? 10))
);
const MAX_LOBBY_COUNT = Math.min(
  64,
  Math.max(BROWSER_LOBBY_COUNT, Number(process.env.OPEN_LOBBY_POOL_MAX ?? 32))
);
lobbyService.configureLobbyPool(BROWSER_LOBBY_COUNT, MAX_LOBBY_COUNT);

function replenishOpenLobbyPool(): { created: number; pruned: number } {
  return lobbyService.replenishOpenLobbyPool();
}

const universalChat = new UniversalChatHub();

const handleApi = createApiHandler({
  lobbies: lobbyService,
  matchmaking: matchmakingService,
  sessions: sessionService,
  registry,
  universalChat,
  joinTokenSecret: JOIN_TOKEN_SECRET,
});

const httpServer = createServer(async (req, res) => {
  applySecurityHeaders(res);
  const url = new URL(req.url ?? "/", "http://localhost");
  const reqPath = url.pathname;

  if (reqPath === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, workerId: registry.workerId() }));
    return;
  }

  if (reqPath === "/health/assets" || reqPath === "/api/diagnostics/character-assets") {
    const report = auditCharacterAssets(CLIENT_DIST);
    res.writeHead(report.ok ? 200 : 503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ workerId: registry.workerId(), ...report }));
    return;
  }
  try {
    const handled = await handleApi(req, res);
    if (handled) return;
  } catch (err) {
    console.error(err);
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "internal" }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

function resolveConnectionIdentity(
  lobbyId: string,
  playerToken: PlayerToken | null,
  legacyPlayerId: string | null
): { playerId: string } | { error: string } {
  if (playerToken) {
    const verified = verifyJoinToken(playerToken, JOIN_TOKEN_SECRET);
    if (!verified.ok) return { error: `invalid_token:${verified.reason}` };
    if (!isValidLobbyId(verified.claims.lobbyId)) return { error: "invalid_token:lobby" };
    if (verified.claims.lobbyId !== lobbyId) return { error: "lobby_mismatch" };
    if (!isValidPlayerId(verified.claims.playerId)) return { error: "invalid_token:player" };
    return { playerId: verified.claims.playerId };
  }
  if (MATCH_ID_LEGACY && lobbyId === MATCH_ID_LEGACY && legacyPlayerId) {
    return { playerId: legacyPlayerId };
  }
  return { error: "player_token_required" };
}

wss.on("connection", (ws, req) => {
  const url = new URL(req.url ?? "", `http://${req.headers.host}`);
  const channel = url.searchParams.get("channel");

  if (channel === "universal") {
    const sessionToken = url.searchParams.get("sessionToken");
    const rawName = url.searchParams.get("displayName") ?? url.searchParams.get("name");
    const identity = resolveUniversalChatIdentity(sessionService, sessionToken, rawName);
    if (!identity.ok) {
      ws.close(4401, identity.reason);
      return;
    }
    universalChat.addConnection(
      identity.playerId,
      identity.displayName,
      ws,
      identity.canSendChat
    );
    return;
  }

  const lobbyId =
    url.searchParams.get("lobbyId") ??
    url.searchParams.get("matchId") ??
    (MATCH_ID_LEGACY ?? "");
  const playerToken = url.searchParams.get("playerToken");
  const legacyPlayerId = url.searchParams.get("playerId");

  if (!lobbyId) {
    ws.close(4400, "lobbyId required");
    return;
  }
  if (!isValidLobbyId(lobbyId) && !(MATCH_ID_LEGACY && lobbyId === MATCH_ID_LEGACY)) {
    ws.close(4400, "invalid_lobby_id");
    return;
  }

  const identity = resolveConnectionIdentity(
    lobbyId,
    playerToken,
    legacyPlayerId
  );
  if ("error" in identity) {
    ws.close(4401, identity.error);
    return;
  }

  let room = registry.getLocalRoom(lobbyId);
  if (!room) {
    if (MATCH_ID_LEGACY && lobbyId === MATCH_ID_LEGACY) {
      room = new MatchRoom(lobbyId, roomAuth);
      registry.registerLocalRoom(lobbyId, room);
    } else {
      ws.close(4404, "lobby_not_found");
      return;
    }
  }

  const playerId = identity.playerId;
  room.addConnection(playerId, ws);

  ws.on("message", (data) => {
    room!.handleMessage(playerId, data.toString());
  });

  ws.on("close", () => {
    room!.handleDisconnect(playerId, ws);
  });

  room.sendTo(playerId, {
    type: "cantor_line",
    text: "Welcome to the Attic Sanctum.",
    phase: room.engine.state.phase,
  });
  room.broadcast();
});

const MATCHMAKING_TICK_MS = 2000;
setInterval(() => {
  matchmakingService.tryFillBatch();
}, MATCHMAKING_TICK_MS);

const LOBBY_POOL_TICK_MS = 15_000;
setInterval(() => {
  replenishOpenLobbyPool();
}, LOBBY_POOL_TICK_MS);

httpServer.listen(PORT, () => {
  const assetAudit = auditCharacterAssets(CLIENT_DIST);
  console.log(
    `Character assets: day=${assetAudit.summary.daySpritesPresent}/${assetAudit.summary.daySpritesExpected} silhouettes=${assetAudit.summary.silhouettesPresent}/${assetAudit.summary.silhouettesExpected} dist=${CLIENT_DIST}`
  );
  if (!assetAudit.ok) {
    console.warn(
      `Character asset audit FAILED — missing day sprites=${assetAudit.missingDaySprites.length} (GET /health/assets for detail)`
    );
  }
  if (assetAudit.summary.silhouettesPresent < assetAudit.summary.silhouettesExpected) {
    console.warn(
      `Night silhouettes incomplete (${assetAudit.summary.silhouettesPresent}/${assetAudit.summary.silhouettesExpected}) — client falls back to day sprites`
    );
  }
  const seeded = replenishOpenLobbyPool();
  console.log(
    `Open lobby pool: browser=${BROWSER_LOBBY_COUNT} max=${MAX_LOBBY_COUNT} created=${seeded.created} pruned=${seeded.pruned} listed=${lobbyService.listBrowserLobbies().length}`
  );
  console.log(`Witch Hunt match server listening on :${PORT} worker=${registry.workerId()}`);
  console.log(`REST  POST /api/auth/session, /api/matchmaking/enqueue, /api/lobbies`);
  console.log(`WS    /ws?lobbyId=&playerToken=`);
  if (process.env.REDIS_URL) {
    console.log(`Registry: Redis (${process.env.REDIS_URL})`);
  } else {
    console.log(`Registry: in-memory (set REDIS_URL for multi-instance)`);
  }
  if (MATCH_ID_LEGACY) {
    console.log(`Legacy dev room MATCH_ID=${MATCH_ID_LEGACY} (playerId query allowed)`);
  }
});