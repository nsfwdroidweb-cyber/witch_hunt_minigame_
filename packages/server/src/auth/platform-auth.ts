import { randomUUID } from "node:crypto";
import { isValidPlayerId, type SessionPlatform } from "@witch-hunt/shared";

export type PlatformAuthSuccess = {
  playerId: string;
  displayName: string;
  platform: SessionPlatform;
};

export type PlatformAuthResult =
  | { ok: true; identity: PlatformAuthSuccess }
  | { ok: false; code: "not_configured" | "bad_token" | "bad_request"; message: string };

export type DevSessionBody = {
  platform: "dev";
  displayName: string;
  playerId?: string;
};

/** Browser / duckdns sessions — allowed in production for universal chat. */
export type WebSessionBody = {
  platform: "web";
  displayName: string;
  playerId?: string;
};

export type FacebookSessionBody = {
  platform: "facebook";
  platformToken: string;
};

export type RedditSessionBody = {
  platform: "reddit";
  platformToken: string;
};

export type SessionRequestBody =
  | DevSessionBody
  | WebSessionBody
  | FacebookSessionBody
  | RedditSessionBody;

function browserPlatformSession(
  body: DevSessionBody | WebSessionBody,
  platform: "dev" | "web"
): PlatformAuthResult {
  const displayName =
    typeof body.displayName === "string" && body.displayName.trim()
      ? body.displayName.trim().slice(0, 32)
      : "Pilgrim";
  let playerId: string = randomUUID();
  if (typeof body.playerId === "string" && body.playerId.trim()) {
    const trimmed = body.playerId.trim();
    if (!isValidPlayerId(trimmed)) {
      return { ok: false, code: "bad_request", message: "invalid playerId" };
    }
    playerId = trimmed;
  }
  return { ok: true, identity: { playerId, displayName, platform } };
}

function parseDevFbRedditTestToken(
  platform: "facebook" | "reddit",
  platformToken: string
): PlatformAuthSuccess | null {
  const prefix = platform === "facebook" ? "dev-fb:" : "dev-reddit:";
  if (!platformToken.startsWith(prefix)) return null;
  const rest = platformToken.slice(prefix.length);
  const colon = rest.indexOf(":");
  if (colon <= 0) return null;
  const playerId = rest.slice(0, colon);
  const displayName = rest.slice(colon + 1);
  if (!playerId || !displayName) return null;
  return { playerId, displayName: displayName.slice(0, 32), platform };
}

export function verifyPlatformSession(body: unknown): PlatformAuthResult {
  if (!body || typeof body !== "object") {
    return { ok: false, code: "bad_request", message: "JSON body required" };
  }
  const platform = (body as { platform?: string }).platform;

  if (platform === "web") {
    return browserPlatformSession(body as WebSessionBody, "web");
  }

  if (platform === "dev") {
    if (
      process.env.NODE_ENV === "production" &&
      process.env.ALLOW_DEV_PLATFORM_AUTH !== "1"
    ) {
      return { ok: false, code: "bad_request", message: "dev platform auth disabled in production" };
    }
    return browserPlatformSession(body as DevSessionBody, "dev");
  }

  if (platform === "facebook") {
    const secret = process.env.FB_APP_SECRET;
    if (!secret) {
      return {
        ok: false,
        code: "not_configured",
        message: "Facebook auth requires FB_APP_SECRET (set to dev for local test tokens)",
      };
    }
    const platformToken = (body as FacebookSessionBody).platformToken;
    if (typeof platformToken !== "string" || !platformToken.trim()) {
      return { ok: false, code: "bad_request", message: "platformToken required" };
    }
    if (secret === "dev") {
      const identity = parseDevFbRedditTestToken("facebook", platformToken.trim());
      if (!identity) {
        return {
          ok: false,
          code: "bad_token",
          message: 'With FB_APP_SECRET=dev use platformToken "dev-fb:{playerId}:{displayName}"',
        };
      }
      return { ok: true, identity };
    }
    return {
      ok: false,
      code: "not_configured",
      message: "Facebook SignedPlayerInfo verification not implemented in this build",
    };
  }

  if (platform === "reddit") {
    const clientId = process.env.REDDIT_CLIENT_ID;
    if (!clientId) {
      return {
        ok: false,
        code: "not_configured",
        message: "Reddit auth requires REDDIT_CLIENT_ID (set to dev for local test tokens)",
      };
    }
    const platformToken = (body as RedditSessionBody).platformToken;
    if (typeof platformToken !== "string" || !platformToken.trim()) {
      return { ok: false, code: "bad_request", message: "platformToken required" };
    }
    if (clientId === "dev") {
      const identity = parseDevFbRedditTestToken("reddit", platformToken.trim());
      if (!identity) {
        return {
          ok: false,
          code: "bad_token",
          message:
            'With REDDIT_CLIENT_ID=dev use platformToken "dev-reddit:{playerId}:{displayName}"',
        };
      }
      return { ok: true, identity };
    }
    return {
      ok: false,
      code: "not_configured",
      message: "Reddit OAuth token verification not implemented in this build",
    };
  }

  return { ok: false, code: "bad_request", message: "platform must be facebook, reddit, web, or dev" };
}