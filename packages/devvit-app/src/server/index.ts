/**
 * Minigame-only Devvit server: create posts via menu/install.
 * Graveyard Run is static HTML/JS — no lobby, match, or chat APIs.
 */
import { createServer, getServerPort } from "@devvit/web/server";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { menu } from "./routes/menu.js";
import { triggers } from "./routes/triggers.js";

const app = new Hono();
const internal = new Hono();

internal.route("/menu", menu);
internal.route("/triggers", triggers);

app.route("/internal", internal);

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});