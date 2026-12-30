# Public URL (without buying a domain) and player feedback

## Are you stuck on the IP address?

**No.** The game runs fine on `http://<droplet-ip>/` today, but a **hostname** is better for players (memorable link, HTTPS, Facebook/Reddit allowlists later).

You do **not** need to buy a domain on a registrar to leave the raw IP:

| Option | Cost | HTTPS | Notes |
|--------|------|-------|--------|
| **Keep using the IP** | Free | Hard | Browsers show “Not secure”; Let’s Encrypt does not issue normal certs for bare IPs. Fine for friends/testing. |
| **[sslip.io](https://sslip.io) / [nip.io](https://nip.io)** | Free | Yes (with Caddy) | Point DNS at your IP automatically, e.g. `52-123-45-67.sslip.io` → `52.123.45.67`. Put that host in Caddy; HTTP-01 ACME usually works. |
| **[DuckDNS](https://www.duckdns.org)** | Free | Yes | `yourname.duckdns.org` → your IP; update IP when the droplet changes. |
| **Cloudflare Tunnel** | Free tier | Yes | No open ports required; optional custom domain when you buy one later. |
| **Buy a domain later** | Paid | Yes | Point A/AAAA at the droplet; same Caddy + Let’s Encrypt flow as `Caddyfile.example`. |

**Production hostname:** `https://witchhunt.duckdns.org`

Step-by-step (sign-in, token, cron script): **[duckdns-setup.md](./duckdns-setup.md)**.

From a Cloud Agent with deploy SSH + `WITCH_HUNT_DUCKDNS_TOKEN` in secrets:

```bash
bash scripts/deploy/install-duckdns-edge.sh
```

The Node app stays on `127.0.0.1:8787`; only the edge hostname changes.

## Player feedback and bugs — use GitHub

Hosting a separate “feedback database” on the droplet is unnecessary. **GitHub Issues** on this repo gives you:

- One place to read bugs, ideas, and updates (web, mobile app, email notifications)
- Labels (`bug`, `enhancement`, `player-feedback`)
- Templates so reports include steps to reproduce
- Linking issues to PRs and milestones

**Where you view feedback:** [github.com/n0social/Witch_Hunt_Game/issues](https://github.com/n0social/Witch_Hunt_Game/issues) — filter by label, sort by newest, subscribe to the repo for alerts.

**In-game entry point:** Title screen **Feedback** opens the GitHub “choose issue type” page (works on IP or any hostname). Override the URL at build time with `VITE_FEEDBACK_URL` if you use a fork.

**Optional later:** [GitHub Discussions](https://docs.github.com/en/discussions) for informal chat; keep Issues for actionable bugs.

## Facebook / Reddit embeds

Those platforms require **allowlisting your API/WebSocket host**. When you move from IP → hostname, update the allowlist to the same host Caddy serves (not `localhost`).