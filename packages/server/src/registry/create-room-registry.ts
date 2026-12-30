import { hostname } from "node:os";
import { randomUUID } from "node:crypto";
import { Redis } from "ioredis";
import type { RoomRegistry } from "./room-registry.js";
import { InMemoryRoomRegistry } from "./in-memory-room-registry.js";
import { RedisRoomRegistry } from "./redis-room-registry.js";

export function defaultWorkerId(): string {
  return process.env.WORKER_ID ?? `${hostname()}-${randomUUID().slice(0, 8)}`;
}

export function defaultWsBaseUrl(port: number): string {
  const fromEnv = process.env.PUBLIC_WS_URL?.trim();
  if (fromEnv) return fromEnv;
  return `ws://127.0.0.1:${port}/ws`;
}

export function createRoomRegistry(port: number): RoomRegistry {
  const redisUrl = process.env.REDIS_URL?.trim();
  const workerId = defaultWorkerId();
  if (!redisUrl) {
    return new InMemoryRoomRegistry(workerId);
  }
  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 2,
    lazyConnect: true,
  });
  return new RedisRoomRegistry(redis, workerId, defaultWsBaseUrl(port));
}