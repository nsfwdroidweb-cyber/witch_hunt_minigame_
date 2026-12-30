#!/usr/bin/env bash
set -euo pipefail
PKG="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$PKG/../client/public/assets/teens"
DEST="$PKG/public/assets/teens"
if [[ ! -d "$SRC" ]]; then
  echo "[copy-teen-day-sprites] missing source: $SRC" >&2
  exit 1
fi
mkdir -p "$DEST"
shopt -s nullglob
for f in "$SRC"/*_day.png; do
  cp "$f" "$DEST/"
done