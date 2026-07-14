#!/usr/bin/env bash
set -euo pipefail

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

echo "Installing OKX autonomous agent dashboard dependencies..."
npm ci --prefix "$ROOT/frontend"

echo "Running policy and adapter tests..."
npm test --prefix "$ROOT/frontend"

echo "Setup complete. Start the control room with: npm run dev"
