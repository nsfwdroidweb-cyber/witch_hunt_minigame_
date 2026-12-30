#!/usr/bin/env bash
# Build + typecheck Devvit app (no Reddit login required).
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build -w @witch-hunt/shared # pragma: allowlist secret
npm run test:types -w @witch-hunt/devvit-app
npm run build -w @witch-hunt/devvit-app
echo "devvit-smoke: OK (dist in packages/devvit-app/dist/)"