# Witch Hunt — Social games platform reference

Research notes for shipping **Witch Hunt** as a **server-authoritative** social game embedded in **Facebook (Meta)** and **Reddit**, in the lineage of automated-narrator Mafia (including historic **Facebook Mafia**). Product shape is defined in [platform.md](../../platform.md); match flow in [automated-cantor.md](../../automated-cantor.md).

**v1 player lock:** **8 seats only** (no variable lobby size in production matchmaking). Deck: [roles.md § 8-player deck](../../roles.md#default-deck-v1--8-players-only).

---

## 1. Facebook / Meta social games

### 1.1 History: Canvas → Web Games → Instant Games

| Era | Surface | Notes |
| --- | --- | --- |
| **2007–2010s** | **Canvas / FBML** | Games ran inside Facebook chrome; social graph and invites were core. FBML was deprecated in favor of **iframe Canvas** ([Platform Updates, 2011](https://developers.facebook.com/blog/post/479/)). |
| **2010s–2020s** | **Web Games on Facebook** | Hosted HTML5 iframe; **Facebook Gameroom** desktop client. Community staples included asynchronous and real-time **Mafia** variants in Messenger threads and canvas lobbies. |
| **2016+** | **Instant Games** | Same game binary playable from **Feed** and **Messenger** without leaving the app; `FBInstant` JavaScript SDK. |
| **2021+** | **Approved Partner Program** | New Instant Games submissions require **Approved Partner** status and quality review ([Instant Games docs](https://developers.facebook.com/docs/games/build/instant-games/)). |
| **2025–2026** | **Zero Permissions + Web sunset** | Meta requires migration to **Instant Games with Network Enabled Zero Permissions** (SDK **v8.0**). **Web Games sunset: September 30, 2026** ([blog, July 2025](https://developers.facebook.com/blog/post/2025/07/31/web-and-instant-games-changes/)). |

**Witch Hunt implication:** Target **Instant Games (HTML5)** + external **authoritative game server** (Instant Games is client hosting/discovery; your match logic stays off-platform). Do not plan new **legacy Web Games / Canvas-only** integrations.

### 1.2 Typical Instant Games architecture

```text
┌─────────────────────────────────────────────────────────────┐
│  Facebook / Messenger (FBInstant host, iframe / WebView)   │
│  ┌───────────────────────────────────────────────────────┐ │
│  │ Witch Hunt client (TypeScript, Canvas/WebGL, React UI) │ │
│  │  · Platform adapter: FBInstant init, invites, IAP     │ │
│  │  · Game adapter: WebSocket/SSE → your match server       │ │
│  └───────────────────────────────────────────────────────┘ │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTPS + WSS (your domain allowlisted)
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  Witch Hunt game server (authoritative)                      │
│  Auth ← validate SignedPlayerInfo                            │
│  Match workers ← state machine, roles, votes, night queue    │
│  Realtime hub ← rooms per matchId                            │
│  Postgres/Redis ← accounts, hot match state                  │
└─────────────────────────────────────────────────────────────┘
```

Patterns seen across successful Instant titles:

- **Thin client:** rendering, input, local animation; **never** trusted for roles or outcomes.
- **Signed identity on every session:** `getSignedPlayerInfoAsync` → server verifies HMAC ([SDK reference](https://developers.facebook.com/docs/games/instant-games/sdk/fbinstant7.0/)).
- **Entry-point payloads:** Invites and deep links pass `data` blobs consumed via `FBInstant.getEntryPointData()` for lobby join ([Invites](https://developers.facebook.com/docs/games/acquire/invites/)).
- **Progress / social without over-sharing:** Zero Permissions limits what leaves Meta; friend surfaces use **`getConnectedPlayersAsync`** for in-game overlays ([Zero Permissions FAQ](https://developers.facebook.com/docs/games/build/instant-games/network-enabled-zero-permissions/faq/)).
- **Monetization (optional):** Instant Games IAP on mobile FB apps; not required for Witch Hunt v1.

### 1.3 Authentication

| Step | Client | Server |
| --- | --- | --- |
| Boot | `FBInstant.initializeAsync()` → `startGameAsync()` | — |
| Login proof | `FBInstant.player.getSignedPlayerInfoAsync(requestPayload)` | Verify **signature** with **App Secret** (OAuth2-style HMAC-SHA256); reject expired `issued_at` |
| Session | Attach short-lived **game session token** minted by your server after FB verification | Map `player_id` → internal `accountId`; bind `matchId` + `seatIndex` |
| Subsequent calls | `Authorization: Bearer <gameSession>` + optional signed refresh | Re-validate seat + phase before accepting vote/night intents |

Never trust `FBInstant.player.getID()` alone on the server without signature validation ([Server Communication](https://developers.facebook.com/docs/games/engage/game-bots/server-communication/)).

### 1.4 Friend invites and lobby fill

Two invite flows ([Invites guide](https://developers.facebook.com/docs/games/acquire/invites/)):

| API | Use for Witch Hunt |
| --- | --- |
| **`inviteAsync`** | **Primary for 8-seat lobby:** open “Play with friends,” attach `data: { matchId, inviteCode }` (&lt; 1000 chars stringified). Inviter stays in current context; friends open game with entry payload. |
| **`chooseAsync` + `updateAsync`** | Async “your friend played” nudges; weaker fit for synchronous full-table start. |

**Lobby UX:** Show **6/8 ready** style progress; deep link `matchId` in invite image/text. Messenger **context** can group invitees; still serialize join through your server (first 8 valid joins win seats).

### 1.5 Comparable: automated Mafia on Facebook

Historic and community-run Facebook Mafia often used:

- **Fixed roster** with public “town list” and **private** role channels ([example Messenger adaptation](https://tonyducklow.com/facebook-messenger-mafia/)).
- **Long phase windows** in async play (hours); **real-time** clones (e.g. [Mafiagg](https://mafiagg.com/en/guides/how-to-play-mafia)) use **35s night**, **1–7 min day** discussion, automated tally.

Witch Hunt follows the **real-time automated narrator** pattern ([automated-cantor.md](../../automated-cantor.md)), not async Messenger-day pacing.

---

## 2. Reddit games (Devvit, embedded web)

### 2.1 Platform overview

**Devvit** is Reddit’s developer platform for **interactive posts** (games, polls, live boards) on **Android, iOS, and web** ([interactive posts overview](https://developers.reddit.com/docs/interactive_posts)).

| Building block | Best for |
| --- | --- |
| **Blocks** | Native Reddit UI, fast feed performance, simple interactions |
| **Webviews / Devvit Web** | Full **HTML/CSS/JS** — **Phaser**, **React**, rich pixel UI ([Devvit Web announcement](https://www.reddit.com/r/Devvit/comments/1mpgvda/devvit_0120_devvit_web_is_here/), Aug 2025) |

Official **Phaser** starter: `npm create devvit@latest --template=phaser` ([devvit-template-phaser](https://github.com/reddit/devvit-template-phaser)).

### 2.2 Devvit Web architecture (2025+)

```text
Reddit client (iframe)
  └── Witch Hunt web client (Vite bundle)
        ├── @devvit/web/client → Reddit context, post data
        └── fetch → same-origin /api/* (Hono/Express on Devvit)

Devvit serverless endpoints
  ├── OAuth-ish Reddit user identity (platform)
  ├── Proxy mint game session → Witch Hunt authoritative server
  └── Optional: post metadata, leaderboards, Redis (Devvit)

Witch Hunt authoritative server (external)
  └── Same match engine as Facebook build (platform adapter only differs)
```

**Critical constraints for Devvit-hosted endpoints** ([Devvit Web](https://www.reddit.com/r/Devvit/comments/1mpgvda/devvit_0120_devvit_web_is_here/)):

- **No WebSockets** on Devvit server routes (request/response only).
- **CSP:** client `fetch` limited to app domain.
- **No long-running processes** on Devvit.

**Witch Hunt pattern:** Devvit bundle = **shell + auth handshake**; **realtime match** connects client **directly** to Witch Hunt **WSS** after server mints a scoped token (same as Facebook). Community games (e.g. [Hauntarea](https://github.com/SA-Msweli/hauntarea)) combine **React + Phaser + Hono/tRPC + Redis** on Devvit for turn-based/grid play; synchronous 8-player deduction needs the **external realtime tier**.

### 2.3 Social discovery on Reddit

- **Post-per-session** or **recurring thread** with join code in post body.
- **Subreddit** as venue (dev playtest sub → production hobby sub).
- **Splash screen** on submit drives feed CTR (Devvit 0.12+).
- Moderators create posts via menu actions; not the same as Facebook graph invites — optimize **copy-paste code** + **one-tap open** from post.

### 2.4 Identity

Map **Reddit user id** (from Devvit server) → Witch Hunt `accountId`. Validate on join; never accept display names as proof. Store minimal PII per Reddit developer policy.

---

## 3. Automated narrator games (Facebook Mafia lineage)

### 3.1 Design pattern

| Element | Automated host | Human host |
| --- | --- | --- |
| Phase changes | Server timer + state machine | Voice / table pace |
| Night order | Ordered wake queue, private UI per role | “Close your eyes…”) |
| Vote | UI tap + server tally | Hand raise / chant |
| Win | Parity / elimination check | Same rules, manual count |

References: [Mafiagg rules](https://mafiagg.com/en/guides/how-to-play-mafia), [ManyMini Mafia timers](https://www.manymini.app/games/mafia), open-source [Socket.IO Mafia party](https://github.com/dagim8080-35/mafia-party-game) (intent + server validation).

### 3.2 Player count — **8 locked for v1**

| Source | Typical count | Witch Hunt v1 |
| --- | --- | --- |
| FB Mafia community / canvas lore | 10, 16 tables ([level-design.md](../../level-design.md)) | **8** — readability on mobile circle, faster sessions |
| Modern auto-Mafia | 5–16; **7–9** “classic party” ([hosting guide](https://mafiagg.com/en/guides/host-a-mafia-night)) | **8** matches classic 2-Mafia tables at ManyMini scale |
| Deck table | — | 4 Wayfarer + Salves + Seer vs 2 Witch ([roles.md](../../roles.md)) |

**No Cantor seat:** narrator is not +1 player ([automated-cantor.md](../../automated-cantor.md)).

Future v2 can re-enable 6–12 from deck tables; v1 matchmaking queues only `PLAYER_COUNT = 8`.

### 3.3 Phases and timers (recommended v1 defaults)

Align with [automated-cantor.md](../../automated-cantor.md). Tune via server config.

| Phase | Server behavior | Suggested timer |
| --- | --- | --- |
| **Lobby** | Wait for 8 joins + ready | Idle kick 10 min; no max wait once 8/8 |
| **Deal** | Shuffle fixed 8p `role_id` deck + assign **8 distinct** random `teen_id` (T01–T12); push private role payloads and public teen roster | 5 s auto-advance |
| **Night** | Per-role action windows + Coven block | **45–60 s** per window; end early if all submitted |
| **Dawn** | Publish log, eliminations, win check | 8 s read window |
| **Day discussion** | Chat on for living | **180 s** (3 min) |
| **Day vote** | One vote per living player | **30 s**; lock on submit |
| **Win** | Rematch prompt | Until user leaves |

**Night 1:** Coven **meet only** (no kill), matching common “quiet first night” ([ManyMini](https://www.manymini.app/games/mafia)).

**Tie policy:** Vendetta default — tied top vote → no execution ([automated-cantor.md](../../automated-cantor.md)).

---

## 4. UI patterns (social deduction)

Reference art direction: medieval pixel kits in-repo — see [ui-style-guide.md](./ui-style-guide.md).

![Medieval UI kit](../../../assets/reference/ui-medieval-kit.png)

![Buttons and panels kit](../../../assets/reference/ui-buttons-kit.png)

### 4.1 Lobby (8 seats)

- **Empty seats** or generic placeholders until **Deal**—**v1:** no teen avatar picker ([roles.md](../../roles.md)).
- **Ready** toggle per seat; **Invite** (FB `inviteAsync` / Reddit share post).
- **Semi-open hint:** “This circle includes a **Seer** and **Sister of Salves**.”
- **Start rule:** Auto-start when **8/8 ready** (hostless) → **Deal** assigns random distinct **T01–T12** teens + shuffled secret roles (uncorrelated; server RNG only).

### 4.2 Role reveal (private)

- Full-screen modal after Deal; role card + one-line ability.
- **Coven:** show ally **names** (not witch art).
- Primary button: **NEXT** / acknowledge → night 1.

### 4.3 Night action UI

- Dim sanctum; silhouettes for others ([rules.md](../../rules.md)).
- **Target picker:** grid of legal seats + **SKIP**.
- **Timer bar** (top); no indicator of who else is in a menu.
- **Coven kill vote:** separate step after individual wakes; first night = ally list only.

### 4.4 Day chat

- Bottom **chat dock** + phase banner from Cantor.
- Living: send; eliminated: **ghost** read-only ([§6](#6-chat-platform-vs-in-game-moderation-ghosts)).

### 4.5 Vote UI

- Modal or radial list on avatar tap.
- **v1:** vote **locked on submit**; tally **hidden until phase end** ([automated-cantor.md](../../automated-cantor.md)).
- Confirm with **YES** / undo disabled.

### 4.6 Cantor log

- Scroll / parchment panel; server-sent lines with mechanical outcomes (deaths, ties, win).

Screen-to-asset mapping: [ui-style-guide.md](./ui-style-guide.md).

---

## 5. Server architecture

### 5.1 Match state (authoritative)

Single document per `matchId`:

```text
MatchState
├── version, phase, phaseEndsAt
├── roster[8]: { playerId, teenId, alive, ready, connected }  // teenId set at Deal
├── secrets: role assignments (server only)                   // shuffle at Deal; no teen↔role coupling
├── phasePrivate: per-player action windows, legal targets
├── publicLog[]: dawn/cantor lines
├── votes: encrypted until close (or server-only map)
└── actionLog[]: replay / dispute / anti-cheat
```

All transitions in one **state machine** ([automated-cantor.md](../../automated-cantor.md)); clients receive **diffs** or phase snapshots.

### 5.2 Realtime: WebSockets vs SSE

| Transport | Pros | Cons |
| --- | --- | --- |
| **WebSocket** | Bidirectional; low latency chat + actions | Sticky sessions, infra |
| **SSE** | Simple phase push | Chat/actions need HTTP POST round-trips |

**Recommendation:** **WebSocket** room per `matchId` for v1 (FB + Reddit clients). Heartbeat every 20s; server drives phase timers (do not trust client clocks).

**Reddit note:** WSS terminates on **Witch Hunt server**, not Devvit routes ([§2.2](#22-devvit-web-architecture-2025)).

### 5.3 Chat relay

- Server **fans out** day chat to living + ghost policy.
- Rate limit: e.g. 6 msg / 10 s / player.
- Optional platform profanity filter hook before broadcast.

### 5.4 Anti-cheat

- Accept only **intents:** `{ type: VOTE, targetSeat }`, `{ type: NIGHT_ACTION, stepId, targetSeat | PASS }`.
- Validate: phase, living, faction, step ownership, target legality, duplicate submission.
- Reject client claims of role or other players’ UI state.
- Persist `actionLog` for reports (no human GM).

### 5.5 Reconnect

| Event | Behavior |
| --- | --- |
| Disconnect mid-match | Seat reserved **120 s**; bot play **not** substituted in ranked v1 |
| Reconnect | Same `playerId` + session → same **seat**, **teenId**, **role** for match; resync snapshot + open private window if any |
| Refresh | New WS connection; idempotent re-join |

Emit `CONNECTED` / `DISCONNECTED` badges to lobby only optional; in-match, silhouettes hide disconnect.

---

## 6. Chat: platform vs in-game; moderation; ghosts

| Channel | Where | Use |
| --- | --- | --- |
| **Platform** | Messenger thread, Reddit post comments | Scheduling, memes; **not** authoritative game state |
| **In-game day chat** | Server relay | Accusations, claims, lies |
| **Ghost chat** | Server relay, dead players only | Post-elimination debrief; **no** living players |
| **Coven night** | Private UI only | Not free chat — structured kill vote |

**Moderation:** Report button → flag + log excerpt; auto-filter slurs; ban `accountId`. Follow [Meta UGC policies](https://developers.facebook.com/docs/games/build/instant-games/) and Reddit content rules.

**Ghost players:** On elimination, client moves player to **spectator**: read Cantor log, ghost chat, no votes/night actions ([automated-cantor.md](../../automated-cantor.md)). Optional: ghost guesses mini-game is out of scope v1.

---

## 7. Multiplayer: matchmaking, ready-up, bots

### 7.1 Fixed 8-seat lobbies (v1)

```text
createLobby() → matchId, 8 seats
joinLobby(matchId) → assign seat or queue full
setReady(true)
when readyCount === 8 → phase = Deal
```

**Matchmaking:** Single queue **“8-player Witch Hunt”**; no role or teen preference in v1 (both randomized at **Deal**).

### 7.2 Fill strategies

| Strategy | Recommendation |
| --- | --- |
| **Wait for humans** | **Default ranked / social** — deduction integrity |
| **Invite graph (FB)** | Primary fill mechanism ([§1.4](#14-friend-invites-and-lobby-fill)) |
| **Reddit post + code** | Primary on Reddit ([§2.3](#23-social-discovery-on-reddit)) |
| **Backfill queue** | Merge partial lobbies only if same `PLAYER_COUNT` and ELO band (v2) |
| **Bots fill empty seats** | **Not for v1 live matches** — bots vote/kill predictably and leak fairness; ruins social proof |

**Optional later:** **Practice table** with 7 bots clearly labeled, no stats — separate queue id.

### 7.3 AFK

- Night/day miss → **pass** ([automated-cantor.md](../../automated-cantor.md)).
- Repeated AFK → kick from **next** lobby + brief penalty cooldown.

---

## 8. Cross-platform client matrix

| Concern | Facebook Instant | Reddit Devvit Web |
| --- | --- | --- |
| Auth | SignedPlayerInfo | Devvit server Reddit user |
| Invites | `inviteAsync` + entry data | Post splash + join code |
| Realtime | WSS → game server | WSS → game server |
| Payments | FB IAP (optional) | Reddit Payments API (optional, v2+) |
| Shared code | **≥90%** game UI + scene | Same bundle; adapter injection |

---

## 9. Further reading

- [platform.md](../../platform.md) — hosting checklist
- [automated-cantor.md](../../automated-cantor.md) — state machine
- [ui-style-guide.md](./ui-style-guide.md) — pixel UI mapping
- Meta: [Instant Games](https://developers.facebook.com/docs/games/build/instant-games/), [Web/Instant changes 2026](https://developers.facebook.com/blog/post/2025/07/31/web-and-instant-games-changes/)
- Reddit: [Interactive posts](https://developers.reddit.com/docs/interactive_posts), [Devvit Phaser template](https://github.com/reddit/devvit-template-phaser)