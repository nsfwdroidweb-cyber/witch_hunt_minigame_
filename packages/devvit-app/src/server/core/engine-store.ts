import { redis } from "@devvit/web/server";
import type { MatchEngine } from "@witch-hunt/shared";
import {
  engineToStoredBlob,
  storedBlobToEngine,
  type StoredEngineBlob,
} from "./engine-serialize.js";

function engineKey(postId: string): string {
  return `wh:engine:${postId}`;
}

export async function loadMatchEngine(postId: string): Promise<MatchEngine | null> {
  const raw = await redis.get(engineKey(postId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredEngineBlob;
    if (parsed.v !== 1 || !parsed.state?.matchId) return null;
    return storedBlobToEngine(parsed);
  } catch {
    return null;
  }
}

export async function saveMatchEngine(postId: string, engine: MatchEngine): Promise<void> {
  const blob = engineToStoredBlob(engine);
  await redis.set(engineKey(postId), JSON.stringify(blob));
}

export async function hasMatchEngine(postId: string): Promise<boolean> {
  const raw = await redis.get(engineKey(postId));
  return Boolean(raw);
}