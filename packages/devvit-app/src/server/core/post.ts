import { reddit } from "@devvit/web/server";

export async function createWitchHuntPost(): Promise<{ id: string }> {
  return reddit.submitCustomPost({
    title: "Witch Hunt — join the circle",
    entry: "default",
  });
}