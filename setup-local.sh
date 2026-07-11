#!/bin/bash
# setup-local.sh - Local development setup for MicroPM (OKX ASP)
set -euo pipefail

echo "=== MicroPM / OKX MicroMarket Agent — Dev Setup ==="

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1 — $2"; exit 1; }; }
need node "https://nodejs.org"
need npm  "comes with Node.js"

HAVE_ANCHOR=0
if command -v anchor >/dev/null 2>&1 && command -v solana >/dev/null 2>&1; then
  HAVE_ANCHOR=1
else
  echo "Note: anchor/solana CLI not found — skipping on-chain build/tests."
  echo "      Install: https://www.anchor-lang.com/docs/installation"
fi

echo "Installing root deps..."
npm install

if [ -f program/client/package.json ]; then
  echo "Installing client dependencies..."
  (cd program/client && npm install)
fi

echo "Installing frontend dependencies..."
(cd frontend && npm install)

if [ "$HAVE_ANCHOR" -eq 1 ]; then
  echo "Building MicroPM program..."
  (cd program && anchor build) || echo "anchor build failed — continuing"
  echo "Running program tests..."
  (cd program && anchor test) || echo "anchor test failed (validator?) — continuing"
fi

echo "Running ASP demo + logic simulation..."
npm run demo

echo ""
echo "Setup complete."
echo "  Demo only:     npm run demo"
echo "  Frontend:      npm run frontend"
echo "  Deploy:        ./deploy.sh devnet"
echo ""
