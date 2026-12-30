import { context, reddit } from "@devvit/web/server";
import { validateDisplayName } from "@witch-hunt/shared";
import { Hono } from "hono";
import type { ClientMessage } from "@witch-hunt/shared";
import type {
  ApiError,
  InitResponse,
  JoinLobbyResponse,
  MatchActionRequest,
  MatchActionResponse,
  MatchChatHistoryResponse,
  MatchChatRequest,
  MatchChatResponse,
  MatchLeaveResponse,
  MatchPresenceResponse,
  MatchPrivateResponse,
  MatchProfileRequest,
  MatchProfileResponse,
  MatchReadyResponse,
  MatchStateResponse,
  GlobalChatHistoryResponse,
  GlobalChatRequest,
  GlobalChatResponse,
} from "../../shared/api.js";
import { handlePostChat, handleReadChat } from "../core/match-chat-facade.js";
import {
  fetchWebGlobalChatHistory,
  isWebGlobalChatEnabled,
  postWebGlobalChat,
} from "../core/web-global-chat.js";
import { joinLobbySeat, readLobbySnapshot } from "../core/lobby-store.js";
import { buildMatchStateResponse } from "../core/match-state.js";
import {
  advanceEngineTimers,
  buildPrivateStateForUser,
  getEngineWithTimerAdvance,
  mutateEngine,
  purgeLobbyGhostSeats,
  runMatchAction,
  runMatchLeave,
  runMatchPresence,
  runMatchProfileUpdate,
  toMatchPrivateResponse,
  trySealLobby,
} from "../core/match-authority.js";
import { broadcastMatchState } from "../core/realtime-lobby.js";
import { saveMatchEngine } from "../core/engine-store.js";
import {
  bodyParseErrorResponse,
  enforceUserRateLimit,
  readBoundedJsonBody,
  securityErrorResponse,
} from "../security/http-guards.js";
import { wsPayloadTooLarge } from "../security/http-limits.js";

export const api = new Hono();

async function maybePurgeLobbyGhosts(postId: string): Promise<void> {
  const purged = await purgeLobbyGhostSeats(postId);
  if (purged) {
    await broadcastMatchState(postId);
  }
}

api.get("/init", async (c) => {
  const { postId, subredditName, userId } = context;
  if (!postId) {
    return c.json<ApiError>(
      { status: "error", message: "postId missing from Devvit context" },
      400
    );
  }

  const [snapshot, username] = await Promise.all([
    readLobbySnapshot(postId),
    reddit.getCurrentUsername(),
  ]);

  const fallbackName = username ? `u/${username}` : "Pilgrim";
  const nameCheck = validateDisplayName(fallbackName);
  const displayName = nameCheck.ok ? nameCheck.name : "Pilgrim";

  return c.json<InitResponse>({
    type: "init",
    postId,
    subredditName: subredditName ?? null,
    userId: userId ?? null,
    displayName,
    lobbyStatus: snapshot.lobbyStatus,
    seatsFilled: snapshot.seatsFilled,
    seatsMax: snapshot.seatsMax,
    globalChatAvailable: isWebGlobalChatEnabled(),
  });
});

api.get("/global/chat", async (c) => {
  if (!isWebGlobalChatEnabled()) {
    return c.json<GlobalChatHistoryResponse>({ type: "global_chat_history", lines: [] });
  }
  const limited = await enforceUserRateLimit(c, "match_msg", context.userId ?? "anon", context.postId ?? "global-read");
  if (limited) return limited;
  const lines = await fetchWebGlobalChatHistory();
  return c.json<GlobalChatHistoryResponse>({ type: "global_chat_history", lines });
});

api.post("/global/chat", async (c) => {
  const { postId, userId } = context;
  if (!userId) {
    return c.json<ApiError>({ status: "error", message: "user required" }, 401);
  }
  if (!isWebGlobalChatEnabled()) {
    return c.json<GlobalChatResponse>({
      type: "global_chat",
      ok: false,
      code: "global_chat_disabled",
      message: "Global chat is unavailable",
    });
  }
  const limited = await enforceUserRateLimit(c, "match_msg", userId, postId ?? "global-send");
  if (limited) return limited;

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);
  const body = parsed.value as GlobalChatRequest;
  const text = typeof body.text === "string" ? body.text : "";
  const displayName =
    typeof body.displayName === "string" && body.displayName.trim()
      ? body.displayName.trim()
      : "Pilgrim";

  const result = await postWebGlobalChat(userId, displayName, text);
  if (!result.ok) {
    return c.json<GlobalChatResponse>({
      type: "global_chat",
      ok: false,
      code: result.code,
      message: result.message,
    });
  }
  return c.json<GlobalChatResponse>({
    type: "global_chat",
    ok: true,
    line: result.line,
  });
});

api.post("/lobby/join", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }

  const limited = await enforceUserRateLimit(c, "match_write", userId, postId);
  if (limited) return limited;

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);
  const body = parsed.value as { displayName?: string };
  const name =
    typeof body.displayName === "string" && body.displayName.trim()
      ? body.displayName.trim()
      : "Pilgrim";

  const validated = validateDisplayName(name);
  if (!validated.ok) {
    return c.json<ApiError>(
      { status: "error", message: validated.code, code: validated.code },
      400
    );
  }

  const result = await joinLobbySeat(postId, userId, validated.name);
  if (!result.ok) {
    return c.json<ApiError>({ status: "error", message: result.message }, 400);
  }

  await trySealLobby(postId);
  await broadcastMatchState(postId);
  const snapshot = await readLobbySnapshot(postId);
  return c.json<JoinLobbyResponse>({
    type: "join_lobby",
    postId,
    displayName: result.displayName,
    seatsFilled: snapshot.seatsFilled,
    seatsMax: snapshot.seatsMax,
  });
});

api.get("/match/state", async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ApiError>({ status: "error", message: "postId required" }, 400);
  }
  await maybePurgeLobbyGhosts(postId);
  const state = await buildMatchStateResponse(postId);
  return c.json<MatchStateResponse>(state);
});

api.post("/match/presence", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }

  const limited = await enforceUserRateLimit(c, "match_presence", userId, postId);
  if (limited) return limited;

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);

  const { ok } = await runMatchPresence(postId, userId);
  if (!ok) {
    return c.json<MatchPresenceResponse>({ type: "match_presence", ok: false }, 400);
  }
  return c.json<MatchPresenceResponse>({ type: "match_presence", ok: true });
});

api.post("/match/profile", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }

  const limited = await enforceUserRateLimit(c, "match_write", userId, postId);
  if (limited) return limited;

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);
  const body = parsed.value as MatchProfileRequest | null;
  const displayName = typeof body?.displayName === "string" ? body.displayName : "";
  const result = await runMatchProfileUpdate(postId, userId, displayName);
  if (!result.ok) {
    return c.json<MatchProfileResponse>(
      {
        type: "match_profile",
        ok: false,
        code: result.code,
        message: result.message,
      },
      400
    );
  }
  return c.json<MatchProfileResponse>({
    type: "match_profile",
    ok: true,
    displayName: result.displayName,
  });
});

api.post("/match/tick", async (c) => {
  const { postId, userId } = context;
  if (!postId) {
    return c.json<ApiError>({ status: "error", message: "postId required" }, 400);
  }

  if (userId) {
    const limited = await enforceUserRateLimit(c, "match_write", userId, postId);
    if (limited) return limited;
  }

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);

  await maybePurgeLobbyGhosts(postId);
  const engine = await getEngineWithTimerAdvance(postId);
  if (engine) {
    const changed = advanceEngineTimers(engine);
    if (changed) {
      await saveMatchEngine(postId, engine);
      await broadcastMatchState(postId);
    }
  }
  return c.json<MatchStateResponse>(await buildMatchStateResponse(postId));
});

api.post("/match/ready", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }

  const limited = await enforceUserRateLimit(c, "match_write", userId, postId);
  if (limited) return limited;

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);

  const { ok, message } = await mutateEngine(postId, (engine) => {
    if (engine.state.phase !== "lobby") {
      return true;
    }
    const ready = engine.setReady(userId, true);
    if (!ready) return false;
    if (engine.state.seats.every((s) => s.playerId !== null)) {
      for (const seat of engine.state.seats) {
        seat.ready = true;
      }
      engine.forceDeal();
    }
    return true;
  });

  if (!ok) {
    return c.json<ApiError>({ status: "error", message: message ?? "ready_failed" }, 400);
  }
  return c.json<MatchReadyResponse>({ type: "match_ready", ok: true });
});

api.get("/match/private", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }

  const engine = await getEngineWithTimerAdvance(postId);
  if (!engine) {
    return c.json<ApiError>({ status: "error", message: "No match engine for this post" }, 404);
  }

  return c.json(toMatchPrivateResponse(postId, buildPrivateStateForUser(engine, userId)));
});

api.post("/match/action", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }

  const limited = await enforceUserRateLimit(c, "match_msg", userId, postId);
  if (limited) return limited;

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);
  const body = parsed.value as MatchActionRequest | null;
  const message = body?.message;
  if (!message || typeof message !== "object" || !("type" in message)) {
    return c.json<ApiError>({ status: "error", message: "message required" }, 400);
  }

  let serializedMessage: string;
  try {
    serializedMessage = JSON.stringify(message);
  } catch {
    return c.json<ApiError>({ status: "error", message: "message required", code: "bad_json" }, 400);
  }
  if (wsPayloadTooLarge(serializedMessage)) {
    return securityErrorResponse(c, "message_too_large", "Message too large", 413);
  }

  const { ok, code, message: errMsg, engine, privateRefresh } = await runMatchAction(
    postId,
    userId,
    message as ClientMessage
  );

  if (!ok) {
    return c.json<MatchActionResponse>(
      {
        type: "match_action",
        ok: false,
        code: code ?? "rejected",
        message: errMsg ?? "Action rejected",
      },
      400
    );
  }

  let privateSnap: MatchPrivateResponse | undefined;
  if (privateRefresh && engine) {
    privateSnap = toMatchPrivateResponse(
      postId,
      buildPrivateStateForUser(engine, userId)
    );
  }

  return c.json<MatchActionResponse>({
    type: "match_action",
    ok: true,
    private: privateSnap,
  });
});

api.get("/match/chat", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }
  const lines = await handleReadChat(postId, userId);
  return c.json<MatchChatHistoryResponse>({ type: "match_chat_history", lines });
});

api.post("/match/chat", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }

  const limited = await enforceUserRateLimit(c, "match_msg", userId, postId);
  if (limited) return limited;

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);
  const body = parsed.value as MatchChatRequest | null;
  const text = typeof body?.text === "string" ? body.text : "";
  const result = await handlePostChat(postId, userId, text);
  if (!result.ok) {
    return c.json<MatchChatResponse>(
      {
        type: "match_chat",
        ok: false,
        code: result.code,
        message: result.message,
      },
      400
    );
  }
  return c.json<MatchChatResponse>({
    type: "match_chat",
    ok: true,
    line: result.line,
  });
});

api.post("/match/leave", async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) {
    return c.json<ApiError>({ status: "error", message: "post and user required" }, 401);
  }

  const limited = await enforceUserRateLimit(c, "match_write", userId, postId);
  if (limited) return limited;

  const parsed = await readBoundedJsonBody(c);
  if (!parsed.ok) return bodyParseErrorResponse(c, parsed.code);

  const { ok } = await runMatchLeave(postId, userId);
  if (!ok) {
    return c.json<ApiError>({ status: "error", message: "Leave failed" }, 400);
  }
  return c.json<MatchLeaveResponse>({ type: "match_leave", ok: true });
});