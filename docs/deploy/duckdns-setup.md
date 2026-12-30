# DuckDNS for Witch Hunt (no domain purchase)

DuckDNS is **free**. There is no checkout. You **claim a subdomain** on their site, then a **tiny script on your VPS** tells DuckDNS “my server’s IP is X” every few minutes.

**Your public game URL:** `https://witchhunt.duckdns.org`

---

## How it fits together

```mermaid
flowchart LR
  subgraph once [You do once in browser]
    A[Sign in at duckdns.org]
    B[Create subdomain witchhunt]
    C[Copy your token]
  end
  subgraph server [Your droplet every 5 min]
    D[duck.sh calls DuckDNS API]
    E[DuckDNS DNS A record = your IP]
  end
  subgraph players [Players]
    F[https://www.witchhunt.duckdns.org]
  end
  A --> B --> C
  C --> D
  D --> E --> F
  G[Caddy on droplet] --> F
```

| Piece | What it does |
|--------|----------------|
| **duckdns.org** | DNS: `witchhunt.duckdns.org` → your droplet IP |
| **`~/duckdns/duck.sh` + cron** | Keeps that IP current (DuckDNS official Linux method) |
| **Caddy** | HTTPS certificate + serves the game on the droplet |

This is **not** buying a `.com`. You only get `something.duckdns.org`.

---

## Step 1 — Claim the name (browser)

1. Open [https://www.duckdns.org](https://www.duckdns.org) and sign in (Google/GitHub/etc.).
2. Under **domains**, add a subdomain: **`witchhunt`**  
   (That produces **`witchhunt.duckdns.org`**. Type the left part only; `.duckdns.org` is fixed.)
3. On the same page, copy your **token** (long string near the top). You’ll use it once on the server.

You can leave the IP field blank on the site; the server script will set it.

---

## Step 2 — Give the agent the token (secure)

In **Cursor → Cloud Agents → this environment → Secrets**, add:

- Name: `WITCH_HUNT_DUCKDNS_TOKEN`
- Value: paste the token from DuckDNS

Do not paste the token in chat.

---

## Step 3 — Install cron + script on the droplet

From this repo (Cloud Agent with deploy SSH):

```bash
bash scripts/deploy/install-duckdns-edge.sh
```

That script (matching [DuckDNS’s Linux cron instructions](https://www.duckdns.org/install.jsp)):

- Creates `~/duckdns/duck.sh` with your token and domain `witchhunt`
- Runs `chmod 700 duck.sh`
- Adds cron: `*/5 * * * * ~/duckdns/duck.sh >/dev/null 2>&1`
- Reloads Caddy for `witchhunt.duckdns.org`

**Manual test on the server** (after install):

```bash
~/duckdns/duck.sh
cat ~/duckdns/duck.log   # should contain OK (not KO)
```

---

## Troubleshooting

| Symptom | Fix |
|--------|-----|
| `duck.log` says **KO** | Wrong token or wrong domain string in `duck.sh` (must be `witchhunt`, not the full hostname). |
| HTTPS fails / name doesn’t resolve | Wait a few minutes after first **OK**; confirm subdomain exists on duckdns.org. |
| Port forwarding | **Not needed** on a cloud VPS — the droplet already has a public IP. DuckDNS’s “router” note is for home labs. |

---

## What we already did on the VPS

- Caddy can serve **`witchhunt.duckdns.org`** with Let’s Encrypt once DNS points here.
- Firewall allows **80** and **443**.

After DuckDNS shows **OK**, players can use **`https://witchhunt.duckdns.org/`** instead of the raw IP.