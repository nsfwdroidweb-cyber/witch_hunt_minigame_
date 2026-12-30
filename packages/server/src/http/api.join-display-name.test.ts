import type { IncomingMessage, ServerResponse } from "node:http";
import { describe, expect, it, vi } from "vitest";
import { createApiHandler } from "./api.js";

function mockReq(
  method: string,
  url: string,
  body?: object
): IncomingMessage & { _body?: string } {
  const req = {
    method,
    url,
    [Symbol.asyncIterator]: async function* () {
      if (body !== undefined) {
        yield Buffer.from(JSON.stringify(body));
      }
    },
  } as IncomingMessage & { _body?: string };
  return req;
}

async function invoke(
  handler: ReturnType<typeof createApiHandler>,
  method: string,
  path: string,
  body?: object
): Promise<{ status: number; json: unknown }> {
  const req = mockReq(method, path, body);
  let status = 0;
  let payload = "";
  const res = {
    writeHead: (s: number) => {
      status = s;
    },
    end: (data?: string) => {
      payload = data ?? "";
    },
  } as unknown as ServerResponse;
  const handled = await handler(req, res);
  if (!handled) throw new Error("not handled");
  return { status, json: payload ? JSON.parse(payload) : null };
}

describe("POST /api/lobbies/:id/join displayName", () => {
  it("returns 400 for invalid display names", async () => {
    const joinLobby = vi.fn();
    const handler = createApiHandler({
      lobbies: {
        createLobby: vi.fn(),
        joinLobby,
        listOpenLobbies: vi.fn(),
        getStatus: vi.fn(),
      } as never,
      matchmaking: {} as never,
      sessions: { resolvePlayerId: vi.fn() } as never,
      registry: {} as never,
      universalChat: { updateDisplayName: vi.fn() } as never,
      joinTokenSecret: "test-secret",
    });

    const lobbyId = "11111111-1111-4111-8111-111111111111";

    let r = await invoke(handler, "POST", `/api/lobbies/${lobbyId}/join`, { displayName: "a" });
    expect(r.status).toBe(400);
    expect(r.json).toMatchObject({ error: "invalid_display_name" });
    expect(joinLobby).not.toHaveBeenCalled();

    r = await invoke(handler, "POST", `/api/lobbies/${lobbyId}/join`, { displayName: "" });
    expect(r.status).toBe(400);

    r = await invoke(
      handler,
      "POST",
      `/api/lobbies/${lobbyId}/join`,
      { displayName: "x".repeat(21) }
    );
    expect(r.status).toBe(400);

    r = await invoke(handler, "POST", `/api/lobbies/${lobbyId}/join`, {
      displayName: "n1gg3r",
    });
    expect(r.status).toBe(400);
    expect(r.json).toMatchObject({ error: "invalid_display_name", code: "moderated" });
  });
});