/**
 * Reddit / Devvit web bootstrap.
 *
 * 1. Devvit or OAuth shell provides Reddit identity → platformToken
 * 2. POST /api/auth/session → sessionToken
 * 3. Join lobby or enqueue with sessionToken; WebSocket uses lobby join playerToken
 */
export type RedditBootstrap = {
  playerId: string;
  displayName: string;
  sessionToken: string;
};

export type SessionResponse = {
  sessionToken: string;
  playerId: string;
  displayName: string;
  platform: string;
};

export async function createPlatformSession(
  apiBaseUrl: string,
  body: {
    platform: "facebook" | "reddit" | "dev";
    platformToken?: string;
    displayName?: string;
    playerId?: string;
  }
): Promise<SessionResponse> {
  const res = await fetch(`${apiBaseUrl.replace(/\/$/, "")}/api/auth/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as SessionResponse & { message?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.message ?? data.error ?? `session failed: ${res.status}`);
  }
  return data;
}

export async function bootstrapRedditDev(
  apiBaseUrl: string,
  displayName: string,
  playerId?: string
): Promise<RedditBootstrap> {
  const session = await createPlatformSession(apiBaseUrl, {
    platform: "dev",
    displayName,
    playerId,
  });
  return {
    playerId: session.playerId,
    displayName: session.displayName,
    sessionToken: session.sessionToken,
  };
}

export async function bootstrapReddit(apiBaseUrl: string): Promise<RedditBootstrap> {
  throw new Error(
    "bootstrapReddit requires Devvit/OAuth shell — use bootstrapRedditDev or createPlatformSession"
  );
}