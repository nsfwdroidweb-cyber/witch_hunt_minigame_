import { reddit } from "@devvit/web/server";

export async function createWitchHuntPost(): Promise<{ id: string }> {
  return reddit.submitCustomPost({
    title: "Witch Hunt Minigame — graveyard duel",
    entry: "default",
  });
}