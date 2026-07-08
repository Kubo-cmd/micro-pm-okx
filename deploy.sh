#!/bin/bash
# deploy.sh - Deploy MicroPM to Solana
# Prerequisites: anchor CLI, solana CLI, node/yarn

set -e

NETWORK=${1:-devnet}
echo "Deploying MicroPM to: $NETWORK"

# ===== Build & Deploy MicroPM =====
echo "Building MicroPM program..."
cd program
anchor build

# Get program ID from keypair
PROGRAM_ID=$(solana address -k target/deploy/micropm-keypair.json)
echo "MicroPM Program ID: $PROGRAM_ID"

# Deploy
if [ "$NETWORK" = "devnet" ]; then
  anchor deploy --provider.cluster devnet
else
  anchor deploy --provider.cluster mainnet
fi

cd ..

# ===== Optional: Initialize (if init script exists) =====
if [ -f "program/scripts/init-micropm.ts" ]; then
  echo "Initializing MicroPM on $NETWORK..."
  npx ts-node program/scripts/init-micropm.ts --cluster $NETWORK
else
  echo "Skipping init (no program/scripts/init-micropm.ts found)"
fi

# ===== Save deployment info =====
cat > deployment-${NETWORK}.json << EOF
{
  "network": "$NETWORK",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "micropm": {
    "programId": "$PROGRAM_ID"
  },
  "txodds": {
    "programId": "$([ "$NETWORK" = "devnet" ] && echo "6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J" || echo "9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA")"
  }
}
EOF

echo ""
echo "Deployment complete!"
echo "MicroPM Program ID: $PROGRAM_ID"
echo "Config saved to: deployment-${NETWORK}.json"
echo ""
echo "Next: cd frontend && npm run dev"
