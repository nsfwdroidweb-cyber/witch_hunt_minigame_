# Devvit & Reddit games packaging — research report (Witch Hunt)

**Audience:** Engineering lead deciding how to ship Witch Hunt on Reddit.  
**Date:** 2025-12-16  
**Sources:** [developers.reddit.com](https://developers.reddit.com/), [github.com/reddit/devvit](https://github.com/reddit/devvit), in-repo [deployment.md](../deployment.md), [platform.md](../platform.md), [social-games-platform.md](../design/references/social-games-platform.md).

---

## Executive summary

| Question | Answer |
| --- | --- |
| **What is Devvit?** | Reddit’s hosted platform for **interactive custom posts** (games/apps) on web + iOS + Android. You upload a **bundle** (client static assets + bundled Node server). |
| **Recommended stack (2025+)** | **Devvit Web** — Vite/React (or Phaser) client + Express/Hono-style routes on `@devvit/web/server`. **Blocks** remain supported but are not the path for a rich pixel UI game. |
| **Can Witch Hunt keep the droplet + WebSockets?** | **Not inside the Reddit iframe.** Client network access is **`/api/*` on Reddit’s origin only** (CSP). No browser `wss://witchhunt.duckdns.org`. Server **HTTP fetch** to a personal game host is **discouraged/rejected** for core gameplay ([HTTP fetch policy](https://developers.reddit.com/docs/capabilities/http-fetch)). |
| **What actually works for 8-player realtime Mafia?** | (1) **Port authority** to Devvit (Redis + `/api` + [`connectRealtime`](https://developers.reddit.com/docs/0.11/devvit_web/realtime) or polling), or (2) **Redesign sync** to async/turn-based. A Facebook-style “thin client + external WSS” model **fits Meta, not Devvit CSP**. |
| **Traffic** | Players discover a **mod-installed app** → **custom post** in a subreddit → **inline iframe** (~320–512px tall) → user gesture → **expanded/fullscreen** for real play. Assets and API are **Reddit-hosted**, not your CDN. |
| **Ship flow** | `devvit playtest` → `devvit upload` → `devvit publish` + player-facing **README.md** → review (1–2 days typical; longer if `http` fetch, payments, user actions). |

---

## 1. Platform map: Blocks vs Devvit Web

| | **Blocks** | **Devvit Web** |
| --- | --- | --- |
| UI | Reddit-native components | Your HTML/JS (Vite, React, canvas) |
| Games | Simple interactions | Full game (Phaser, React UI) |
| Client → server | Blocks handlers | `fetch('/api/...')` |
| Status | Legacy / migrate off | **Default for new games** ([0.12 announcement](https://www.reddit.com/r/Devvit/comments/1mpgvda/devvit_0120_devvit_web_is_here/)) |

**Witch Hunt:** Devvit Web client = reuse `packages/client` (with transport swap). Entry UX: splash in feed → **Play** → expanded mode ([launch guide](https://developers.reddit.com/docs/guides/launch/launch-guide)).

---

## 2. Packaging & repository layout

Typical monorepo slice inside a Devvit app:

```text
witch-hunt-devvit/
├── devvit.json          # post entrypoints, server entry, permissions
├── README.md            # Required for publish (players/mods, ≤1000 words)
├── package.json         # dev, build, deploy, launch scripts
├── src/
│   ├── client/          # Vite entry → dist/client (splash + game HTML)
│   ├── server/          # Bundled to dist/server/index.cjs (CommonJS)
│   └── shared/          # Types with @witch-hunt/shared (subset)
└── dist/                # Upload artifact
```

**`devvit.json` highlights** ([schema](https://developers.reddit.com/schema/config-file.v1.json)):

- `post.dir` / `post.entry` — built client (`index.html`, `game.html`, …).
- `post.entrypoints` — `_gameplay`, `_direct_launch`, named routes.
- `server.entry` — **self-contained** Node bundle (no arbitrary native deps).
- `permissions.redis`, `permissions.realtime`, `permissions.http` — explicit caps.

**Limits:** **32 MB** app bundle ([changelog 0.15.7](https://developers.reddit.com/docs/changelog)). Witch Hunt art must stay within static budget or load via allowed `media` APIs.

**CLI lifecycle:**

| Step | Command | Notes |
| --- | --- | --- |
| Local iteration | `devvit playtest r/YourTestSub` | Prerelease `x.y.z.N`; sub **&lt;200** members you mod; **backend not fully local** |
| Private upload | `devvit upload` | Bumps patch from playtest |
| Review | `devvit publish` | Resubmit each release; unlisted default for games |
| Install on big subs | Approved version required | **&gt;200** members |

---

## 3. How traffic flows (player journey)

```text
Subreddit feed / post detail (reddit.com or apps)
        │
        ▼
Custom post iframe (Reddit origin, CSP-locked)
  • Inline height: ~72–512px, width ~288–880px
  • No inline scrolling in feed (review rule)
        │
        │ user taps "Play" / expand
        ▼
Expanded / Direct Launch (mobile fullscreen, web modal)
        │
        ├── Static: JS/CSS from uploaded dist/client
        └── dynamic: fetch('/api/...') → Devvit serverless Node
                    ├── context.userId (Reddit id t2_*)
                    ├── Redis (per subreddit install)
                    ├── realtime.send / scheduler
                    └── optional HTTP fetch (allowlisted domains only)
```

**Not in this path:**

- Browser connections to `https://witchhunt.duckdns.org` or `wss://…` for game API/WS.
- Serving the game UI from your droplet inside the post.

**Playtest URL shape:** `https://www.reddit.com/r/<sub>/?playtest=<app>` ([quickstart](https://developers.reddit.com/docs/quickstart)).

---

## 4. Backend rules that affect Witch Hunt

### 4.1 Execution limits ([platform limits](https://developers.reddit.com/docs/0.11/limits))

| Limit | Value | Impact on match engine |
| --- | --- | --- |
| JS CPU per invocation | **~1s** (pauses during plugin I/O) | Full night loop cannot run in one handler; use scheduler + Redis state |
| Memory | **256 MB** | Usually OK for 8-player state |
| Argument size | **1 MB** | Snapshot payloads must be trimmed |

### 4.2 Redis ([capabilities](https://developers.reddit.com/docs/0.11/capabilities/redis))

Per **subreddit installation** (not global):

- **500 MB** storage, **1000 commands/s**, **5 MB** request size.
- Match rooms, lobbies, tokens → keys scoped by `postId` / room id.
- **No cross-subreddit global lobby** unless product lives in one canonical sub.

### 4.3 Realtime ([Devvit Web realtime](https://developers.reddit.com/docs/0.11/devvit_web/realtime))

- Clients **subscribe** via `connectRealtime`; **cannot publish** directly.
- Server validates moves on `/api/*`, then **`realtime.send`** fan-out.
- Quota: **~100 messages/s** per installation, **1 MB** payload ([realtime quotas](https://developers.reddit.com/docs/0.11/capabilities/realtime)).
- Witch Hunt today: **persistent WebSocket** with client-issued messages — must become **server-mediated** pushes.

### 4.4 HTTP fetch (egress)

- Server can call **allowlisted HTTPS hosts** only ([HTTP fetch](https://developers.reddit.com/docs/capabilities/http-fetch)); **30s** timeout.
- **Personal droplet domains generally not approved** for production apps.
- **Premium capability** + Terms/Privacy required.
- Using fetch to proxy an external game server is **fragile for review** and latency.

### 4.5 No WebSockets (platform)

From Devvit Web launch notes: **single request/response**, **no user-defined WebSockets**, **no streaming** ([r/Devvit 0.12 thread](https://www.reddit.com/r/Devvit/comments/1mpgvda/devvit_0120_devvit_web_is_here/)). Reference FPS titles use **polling** ([SHOOTINGDIT](https://developers.reddit.com/apps/shootingdit)).

---

## 5. Identity & auth

| Layer | Witch Hunt today | Devvit |
| --- | --- | --- |
| Player id | `playerId` + HMAC `playerToken` after `POST /api/auth/session` | **`context.userId`** on every `/api` call |
| Reddit OAuth | Stub (`REDDIT_CLIENT_ID=dev`) | **Automatic** in iframe; no manual token in client |
| Display name | Validated display name | Fetch via Reddit API (`getCurrentUsername`, etc.) |

**Work:** Replace `embed-reddit` bootstrap with Devvit server minting **game session** stored in Redis, or fold join claims into Devvit routes. Production `platform-auth.ts` Reddit path must implement real verification or be bypassed inside Devvit `userId`.

---

## 6. Gap analysis: current Witch Hunt vs Devvit

| Component | Today (`packages/server` + droplet) | Devvit packaging |
| --- | --- | --- |
| **Client** | Vite SPA, `wss://host/ws` | Same UI; replace WS with `/api` + `connectRealtime` |
| **Match room** | `match-room.ts`, in-memory / optional Redis | Redis state machine + short handlers |
| **Timers** | Server intervals / phase ticks over WS | Scheduler cron / `runJob` + push updates ([scheduler limits](https://developers.reddit.com/docs/0.11/capabilities/scheduler)) |
| **Chat** | Universal + lobby WS hubs | `/api/chat` + realtime or poll; rate limits redesigned |
| **Lobby browser** | Open lobby pool API | Per-post or per-sub rooms; join codes in post body |
| **Hosting** | Caddy + Node on droplet | Upload bundle; **no** inbound ports |
| **Assets** | `/ui-kit`, teens sprites | `dist/client` + `assets/` in bundle (watch 32 MB) |

**Internal doc tension:** [deployment.md § Reddit](../deployment.md) suggests **external WSS** like Facebook. That matches **CORS/WSS allowlist** thinking for **Meta Instant Games**, but **conflicts with Devvit CSP** for in-post play. Treat external droplet as **Facebook + standalone web**; treat **Reddit** as **separate port** unless Reddit policy explicitly allows outbound game sockets (not documented).

---

## 7. What you need to do (checklists)

### 7.1 Reddit / Devvit account & project

- [ ] Reddit developer account, `devvit login`
- [ ] Create app at [developers.reddit.com/new](https://developers.reddit.com/new) (Devvit Web template)
- [ ] Moderated **playtest subreddit** (&lt;200 members)
- [ ] Production **community sub** for launch (non-test)
- [ ] Player/moderator **README.md** (controls, install, menus)

### 7.2 Devvit app engineering

- [ ] Scaffold `devvit.json` entrypoints: splash + gameplay (`_gameplay` / expanded)
- [ ] Bundle client from `@witch-hunt/client` (env: `VITE_API_BASE=''` relative `/api`)
- [ ] Port auth: map `context.userId` → seat join
- [ ] Replace `WebSocket` protocol with:
  - [ ] REST poll for state **or** `connectRealtime` channels per room
  - [ ] Server-only phase advancement (scheduler)
- [ ] Move or reimplement match logic in `src/server` using `@witch-hunt/shared` engine
- [ ] Redis schema for rooms (TTL, post-scoped keys)
- [ ] Chat + notify SFX stay client-side; no change to platform rules
- [ ] Mobile: 320px inline splash; expanded for vote rail + chat ([ui-style-guide](../design/references/ui-style-guide.md))

### 7.3 Compliance & launch

- [ ] [Devvit Rules](https://developers.reddit.com/docs/next/devvit_rules) — no “play full version off-site” as primary loop
- [ ] Privacy/deletion triggers for Redis ([rules](https://developers.reddit.com/docs/next/devvit_rules))
- [ ] `devvit publish`; plan **weekly** release cadence (re-review per version)
- [ ] Featuring: [Feature guide](https://developers.reddit.com/docs/guides/launch/feature-guide), r/GamesOnReddit, games feed criteria

### 7.4 What can stay on the droplet

- **Facebook** Instant Games / external web client (current architecture)
- **Standalone** `witchhunt.duckdns.org` marketing / non-Reddit players
- **CI, deploy, ops** — not in Reddit iframe path

---

## 8. Architecture options (decision)

### Option A — **Devvit-native realtime** (recommended for in-feed Reddit)

- **Authority:** Devvit server + Redis + shared engine
- **Sync:** `connectRealtime` + `/api` mutations
- **Effort:** High (rewrite transport + timer driving)
- **Pros:** Reviewable, featured, no CSP fight
- **Cons:** 1s JS limits, realtime quotas, per-sub isolation

### Option B — **Devvit shell + external server** (documented in repo; **high policy risk**)

- Devvit only for post / OAuth; client WSS to droplet
- **Blocked by:** CSP (client), fetch policy (server), “off-platform” rules
- **Not recommended** as primary Reddit strategy without Reddit approval

### Option C — **Async / turn-based Reddit edition**

- Smaller sync surface; fits [community games](https://developers.reddit.com/docs/0.11/community_games) guidance
- **Effort:** Medium product change; lower engineering risk on platform

---

## 9. Reference links

- [Quickstart](https://developers.reddit.com/docs/quickstart) · [Migrate to Devvit Web](https://developers.reddit.com/docs/guides/migrate/inline-web-view)
- [Launch guide](https://developers.reddit.com/docs/guides/launch/launch-guide) · [Feature guide](https://developers.reddit.com/docs/guides/launch/feature-guide)
- [HTTP fetch](https://developers.reddit.com/docs/capabilities/http-fetch) · [Redis](https://developers.reddit.com/docs/0.11/capabilities/redis) · [Realtime](https://developers.reddit.com/docs/0.11/devvit_web/realtime)
- [Creating custom posts](https://developers.reddit.com/docs/capabilities/creating_custom_post) · [Limits](https://developers.reddit.com/docs/0.11/limits)
- In-repo: [embed-reddit stub](../../packages/embed-reddit/README.md), [packaging-and-build.md](../packaging-and-build.md)

---

## Bottom line for Witch Hunt

Shipping **inside Reddit** means packaging as a **Devvit Web app**, accepting **Reddit-hosted traffic**, and **replacing WebSockets** with platform primitives. The **droplet + WSS** stack remains valid for **Facebook and open web**, but is **not** something you can embed unchanged in a Devvit iframe. Plan either a **substantial port** of the realtime layer to Devvit or a **different Reddit product shape** (async edition); do not assume the current `push-production.sh` path alone satisfies Reddit play.

---

## 10. Ease of updating after upload (iteration model)

This answers: *once a Devvit package exists, how painful is day‑to‑day change?*

### Three speeds (not one pipeline)

| Mode | Command | Who sees it | Review? | Typical loop |
| --- | --- | --- | --- | --- |
| **Playtest** | `devvit playtest r/YourSub` | You + mods on that sub | **No** | Save → rebuild → new prerelease (`0.0.1.6`) installs on the playtest sub; closest to “hot” iteration ([playtest](https://developers.reddit.com/docs/quickstart)) |
| **Private upload** | `devvit upload` | Your developer account | **No** | Same bits as playtest, version bumps to stable patch (`0.0.2`); still not player-facing until installed |
| **Published** | `devvit publish` | Installs that update to this version | **Yes** | Reddit reviews **every** version you want live; aim **1–2 business days** for small updates; new apps / fetch / payments slower ([launch guide](https://developers.reddit.com/docs/guides/launch/launch-guide)) |

**During early build:** almost all work should stay in **playtest**—functionally similar to `push-production.sh` cadence, but Reddit-hosted. You are **not** blocked by review while iterating.

**After players depend on a published version:** updates are **not** seamless like droplet deploy. Reddit explicitly recommends **batching** publishes (e.g. weekly). Each publish is a gate—not continuous delivery.

### What updates smoothly vs what does not

| Change type | In playtest | After publish |
| --- | --- | --- |
| Client UI, assets, SFX | Re-upload / playtest refresh | New publish + review + subs install/update version |
| Server `/api` + Redis schema | Same | Same; **plan Redis migrations** (version keys, TTL) because old posts may still exist |
| `devvit.json` permissions (http, realtime) | May need re-upload validation | Often **longer review** |
| Shared game rules (`@witch-hunt/shared`) | Bump dependency, rebuild bundle | Same publish cycle |

**Installations:** Approved versions on a subreddit update when moderators/devs move the install to a newer **approved** build. Public Limited allowlists affect who can install unlisted versions ([launch guide](https://developers.reddit.com/docs/guides/launch/launch-guide)).

### Making the *port* easy to maintain (Witch Hunt at “barely working”)

Because the product is early, structure matters more than polish:

1. **One rules engine** — keep `@witch-hunt/shared` as the only source of phase logic; Devvit `src/server` calls the same engine the droplet uses (different **I/O adapter** only).
2. **Transport adapter in client** — thin `MatchTransport` interface: `DropletWebSocket` vs `DevvitApiRealtime`; UI code stays shared.
3. **Separate package** — e.g. `packages/devvit-app/` in the monorepo with workspace deps on `client` + `shared`, not a second copy of the game.
4. **Defer first publish** until playtest covers one full 8p match on mobile expanded + web.

That way, **most future work** is still “edit monorepo → playtest,” and publish is an occasional release step—not a rewrite per fix.

### Seamless vs not — honest scorecard

| Dimension | Ease (1–5) | Notes |
| --- | --- | --- |
| Day‑to‑day dev on Reddit infra | **5** | Playtest loop |
| Parity with droplet deploy speed for **players** | **2** | Review + version installs |
| Keeping Reddit + droplet in sync | **4** | If shared `shared` + transport adapter |
| Large realtime refactors later | **3** | Redis/realtime quotas constrain design |

**Verdict:** Uploading to Devvit does **not** trap you—**playtest** iteration is smooth. **Player-facing** updates are **moderately** painful (review batching). At your current maturity, starting the Devvit port **now** in parallel (playtest-only) is low risk and avoids a big-bang later; just don’t expect `git push → live on Reddit in 60s` until you accept the publish cadence.