import type { UiResponse } from "@devvit/web/shared";
import { context } from "@devvit/web/server";
import { Hono } from "hono";
import { createWitchHuntPost } from "../core/post.js";

export const menu = new Hono();

menu.post("/post-create", async (c) => {
  try {
    const post = await createWitchHuntPost();
    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      },
      200
    );
  } catch (error) {
    console.error("menu post-create failed", error);
    return c.json<UiResponse>({ showToast: "Failed to create Witch Hunt post" }, 400);
  }
});