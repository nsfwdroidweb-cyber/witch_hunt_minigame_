import { realtime } from "@devvit/web/server";
import { buildMatchStateResponse } from "./match-state.js";

export async function broadcastMatchState(postId: string): Promise<void> {
  const state = await buildMatchStateResponse(postId);
  await realtime.send(postId, state);
}