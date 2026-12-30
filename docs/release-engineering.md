# Witch Hunt — Release engineering

Branching, versioning, CI gates, feature flags, and rollback for monorepo releases to **staging** and **production**.

**See also:** [deployment.md](./deployment.md) · [packaging-and-build.md](./packaging-and-build.md) · [production-readiness-inventory.md](./production-readiness-inventory.md)

---

## Branching model

```text
main                 ← production-ready; protected
  └── feature/*      ← short-lived gameplay/platform work
  └── cursor/*       ← agent/docs branches (merge via PR)
```

| Branch | Purpose |
| --- | --- |
| `main` | Source of truth for ship; tagged releases |
| Feature branches | One logical change; PR to `main` |
| Release branch (optional) | `release/vX.Y.Z` soak on staging only |

**No long-lived `develop` required** for small team; use staging deploy from `main` commit SHA or release branch.

---

## Versioning & tags

| Artifact | Scheme |
| --- | --- |
| Git tag | **Semver** `vMAJOR.MINOR.PATCH` on monorepo root |
| npm workspace | Bump `@witch-hunt/*` versions together on release |
| Platform bundles | Label build with git SHA + tag in client console / `/health` |

**Changelog:** maintain `CHANGELOG.md` at root (Keep a Changelog format) — sections: Added, Changed, Fixed, Security.

---

## Pre-release gates

| Gate | Command / action |
| --- | --- |
| Unit tests | `npm test` |
| Build | `npm run build` |
| 8-tab smoke | Manual or scripted Playwright (future) — 8 contexts, all Ready, one full night/day |
| Protocol secrecy review | No new fields in `state_snapshot` that leak `role_id` |
| Lint (when added) | `npm run lint` in CI |
| Staging soak | Optional 24h with internal players |

**Block release if:** P0 items in [production-readiness-inventory.md](./production-readiness-inventory.md) unresolved for that environment (e.g. auth on prod).

---

## CI/CD (target pipeline)

**Status today:** no `.github/workflows` — implement before production ship.

Suggested GitHub Actions workflow:

```yaml
# .github/workflows/ci.yml (sketch)
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "22", cache: npm }
      - run: npm ci
      - run: npm test
      - run: npm run build
  # deploy-staging:
  #   needs: test
  #   if: github.ref == 'refs/heads/main'
  #   ...
```

| Stage | Trigger | Deliverable |
| --- | --- | --- |
| CI | PR + push | Test + build artifacts |
| Staging deploy | merge to `main` | Client to staging CDN; server image |
| Production deploy | tag `v*` | Manual approval; promote same SHA |
| FB upload | tag or manual | Instant Games zip from `client/dist` |

---

## Feature flags

Use flags to ship **incomplete mechanics** without exposing in production UI.

| Layer | Mechanism |
| --- | --- |
| Server | Env `FEATURE_*` or config service — e.g. `FEATURE_ELDER_VOTE=false` |
| Client | `VITE_FEATURE_*` baked at build; hide UI for disabled roles |
| Matchmaking | Toggle queue vs invite-only at staging |

**v1 examples:**

| Flag | Default prod | Notes |
| --- | --- | --- |
| Open queue | off until soak | Friends-only lobbies first |
| Running vote tally | off | Matches [automated-cantor.md](./automated-cantor.md) hidden-until-close |
| Elder / expanded deck | off | Not in v1 deck |

Document flag state in release notes.

---

## Rollback

| Component | Rollback action |
| --- | --- |
| **Server** | Redeploy previous container image / revert ECS task definition |
| **Client CDN** | Serve previous `index.html` + prior hashed assets (keep last N builds) |
| **Facebook** | Re-upload previous Instant bundle version |
| **Database** | Forward-only migrations; avoid destructive rollback — feature flag off instead |

**Match in flight:** old server drain; in-memory matches may drop — communicate maintenance window if unavoidable.

---

## Release communication

1. Update `CHANGELOG.md`
2. GitHub Release notes from changelog
3. Platform-specific “What’s new” if Meta/Reddit review requires
4. Internal: staging SHA, tag, deployer, smoke result

---

## Artifact retention

| Artifact | Retention |
| --- | --- |
| Server Docker images | Last 10 tags |
| Client `dist` zip | Per release tag in object storage |
| CI logs | 90 days |

---

## Related checklists

- Ship: [deployment.md § Ship checklist](./deployment.md#ship-checklist-v1)
- Gaps: [production-readiness-inventory.md](./production-readiness-inventory.md)