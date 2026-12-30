/**
 * Facebook Instant Games bootstrap.
 *
 * 1. FBInstant.initializeAsync() → startGameAsync()
 * 2. getSignedPlayerInfoAsync() → platformToken for POST /api/auth/session
 * 3. Use sessionToken before POST /api/lobbies/:id/join or matchmaking enqueue
 */
export type FacebookBootstrap = {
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

/** Dev/test helper until FBInstant is wired in hosted context. */
export async function bootstrapFacebookDev(
  apiBaseUrl: string,
  displayName: string,
  playerId?: string
): Promise<FacebookBootstrap> {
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

export async function bootstrapFacebook(apiBaseUrl: string): Promise<FacebookBootstrap> {
  const win = globalThis as { FBInstant?: unknown };
  if (!win.FBInstant) {
    throw new Error(
      "bootstrapFacebook requires FBInstant — use bootstrapFacebookDev for local API testing"
    );
  }
  throw new Error(
    "FBInstant session exchange not wired — call createPlatformSession with signed platformToken"
  );
}