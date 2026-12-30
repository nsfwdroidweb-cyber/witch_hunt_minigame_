import type { TriggerResponse } from "@devvit/web/shared";
import { context } from "@devvit/web/server";
import { Hono } from "hono";
import { createWitchHuntPost } from "../core/post.js";

export const triggers = new Hono();

triggers.post("/on-app-install", async (c) => {
  try {
    const post = await createWitchHuntPost();
    const input = await c.req.json().catch(() => ({ type: "onAppInstall" }));
    return c.json<TriggerResponse>(
      {
        status: "success",
        message: `Witch Hunt Minigame post created in r/${context.subredditName} (${post.id}, ${input.type ?? "install"})`,
      },
      200
    );
  } catch (error) {
    console.error("on-app-install failed", error);
    return c.json<TriggerResponse>(
      { status: "error", message: "Failed to create initial post" },
      400
    );
  }
});