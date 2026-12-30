# Witch Hunt — Packaging & build

How the monorepo produces **production artifacts**: shared library, Node server, and static client for CDN / platform upload.

**See also:** [implementation.md](./implementation.md) · [deployment.md](./deployment.md) · [release-engineering.md](./release-engineering.md)

---

## Monorepo layout

```text
witch-hunt/                    # npm workspaces root
├── package.json
├── packages/
│   ├── shared/                # @witch-hunt/shared
│   ├── server/                # @witch-hunt/server
│   ├── client/                # @witch-hunt/client
│   ├── devvit-app/            # @witch-hunt/devvit-app — Reddit Devvit Web upload
│   ├── embed-facebook/        # stub — platform adapter (future)
│   └── embed-reddit/          # bootstrap notes → see devvit-app
└── docs/
```

---

## Build order

**Always build dependencies first** — server and client import compiled `@witch-hunt/shared` from `packages/shared/dist`.

```bash
npm install
npm run build
```

Equivalent explicit steps:

```bash
npm run build -w @witch-hunt/shared
npm run build -w @witch-hunt/server
npm run build -w @witch-hunt/client
```

| Package | Command | Output |
| --- | --- | --- |
| `shared` | `tsc` | `packages/shared/dist/*.js` + `.d.ts` |
| `server` | `tsc` | `packages/server/dist/index.js` |
| `client` | `tsc` + `vite build` | `packages/client/dist/` (static site) |
| `devvit-app` | `npm run build:devvit` or `vite build` in package | `packages/devvit-app/dist/` → `devvit upload` |

Root `npm test` runs Vitest against shared (and any package tests) **without** requiring prod client bundle.

---

## Production bundles

### Client (static)

| Artifact | Role |
| --- | --- |
| `packages/client/dist/index.html` | Entry |
| `packages/client/dist/assets/*` | Hashed JS/CSS |
| `assets/teens`, `assets/roles` | Copied or referenced at build — wire when Pixel Lab lands |

**Hosting:** object storage + CDN (CloudFront, GCS CDN, Vercel static, etc.) **or** zipped upload to **Facebook Instant Games** hosting.

**Build-time env (Vite):**

| Variable | Purpose | Example |
| --- | --- | --- |
| `VITE_WS_URL` | WebSocket origin for production | `wss://api.witchhunt.example/ws` |
| `VITE_API_URL` | REST lobby base | `https://api.witchhunt.example` |
| `VITE_ENV` | `staging` \| `production` | feature flags client-side |

Dev default proxies `/ws` to local server — see client Vite config.

### Server (Node)

| Artifact | Role |
| --- | --- |
| `packages/server/dist/index.js` | HTTP + WS entry |
| `node_modules` (production) | `ws`, `@witch-hunt/shared` |

**Start:**

```bash
npm run build -w @witch-hunt/shared && npm run build -w @witch-hunt/server
npm run start -w @witch-hunt/server
```

**Runtime env:**

| Variable | Default | Required prod | Notes |
| --- | --- | --- | --- |
| `PORT` | `8787` | yes | Listen port |
| `MATCH_ID` | — | **no** | Legacy dev single room only |
| `JOIN_TOKEN_SECRET` | `dev-join-secret-change-me` | **yes** | HMAC signing for `POST …/join` tokens |
| `NODE_ENV` | — | yes | `production` |
| `JWT_SECRET` | — | optional (future) | Long-lived game session beyond join token |
| `FB_APP_SECRET` | — | yes (FB ship) | SignedPlayerInfo verify |
| `REDIS_URL` | — | optional | Room registry |
| `DATABASE_URL` | — | optional | Accounts / audit |
| `CORS_ORIGINS` | — | yes | Comma-separated allowlist |
| `LOG_LEVEL` | `info` | recommended | Structured logs |

Never commit secrets; inject via host secret manager.

---

## Version pinning

| Item | Policy |
| --- | --- |
| Node | Pin LTS in `.nvmrc` or `engines` field (add when CI lands) |
| npm lockfile | Commit `package-lock.json` at root |
| Workspace packages | `0.1.0` private until first platform release |
| Release tag | Monorepo single tag `vX.Y.Z` — see [release-engineering.md](./release-engineering.md) |

---

## Artifact layout for deploy

```text
Release vX.Y.Z
├── client/                    # sync to CDN or FB upload
│   ├── index.html
│   └── assets/
├── server/                    # container image or tarball
│   ├── dist/
│   ├── package.json
│   └── node_modules/ (prod prune)
└── shared/                    # consumed as dependency, not deployed alone
    └── dist/
```

**Split hosts (recommended):**

| Host | Serves |
| --- | --- |
| `game.example.com` or FB CDN | Static client |
| `api.example.com` | Node server + WSS |

Facebook Instant Games requires **allowlisting** `api` domain for XHR/WebSocket.

---

## Docker (optional sketch)

Not required for v1; useful for consistent prod images.

```dockerfile
# Dockerfile.server (sketch)
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages ./packages
RUN npm ci && npm run build -w @witch-hunt/shared && npm run build -w @witch-hunt/server

FROM node:22-alpine
WORKDIR /app
COPY --from=build /app/packages/server/dist ./dist
COPY --from=build /app/packages/server/package.json ./
COPY --from=build /app/packages/shared/dist ../shared/dist
COPY --from=build /app/node_modules ./node_modules
ENV NODE_ENV=production
EXPOSE 8787
CMD ["node", "dist/index.js"]
```

`docker-compose.yml` sketch for local staging:

```yaml
services:
  server:
    build:
      context: .
      dockerfile: Dockerfile.server
    ports: ["8787:8787"]
    environment:
      PORT: 8787
      CORS_ORIGINS: "http://localhost:5173"
  # redis:
  #   image: redis:7-alpine
```

Add real Dockerfile to repo when CI image build is prioritized.

---

## Facebook / Reddit packaging notes

| Surface | Client artifact | Server |
| --- | --- | --- |
| **Facebook Instant** | Zip `client/dist` per Meta upload spec + `FBInstant` bootstrap from `embed-facebook` | External HTTPS/WSS URL |
| **Reddit Devvit** | Devvit bundles blocks + may host static or link out | External URL (typical for realtime WS) |

Details: [deployment.md](./deployment.md).