# Architecture — Autonomous Multichain OKX AI

## Purpose

This repository is the control and execution foundation for an autonomous trading agent using OKX Wallet and OKX Onchain OS. Its only execution domain is policy-controlled multichain spot trading.

## Components

### Control room

`frontend/app/page.tsx` exposes the user-owned policy surface:

- strategy preset and execution mode
- chain and asset allowlists
- trade, daily loss, exposure, slippage, frequency, and liquidity limits
- stop-loss and take-profit boundaries
- simulation and MEV-protection requirements
- wallet, DEX, validation, and preview states

### Policy engine

`frontend/lib/agent-policy.ts` defines the versioned `AgentPolicy`, presets, runtime parsing, validation, and risk scoring. Policy validation is deterministic and independent from model output. An AI recommendation cannot override this layer.

### Wallet adapter

`frontend/lib/okx-wallet.ts` currently supports the injected OKX Wallet EIP-1193 interface. It validates EVM account and chain identities and exposes account, network, and disconnect changes to the UI.

Additional wallet families should implement a shared lifecycle—discover, connect, identify, build/sign, submit, and monitor—without leaking chain-specific assumptions into strategy code.

### OKX server adapter

`frontend/lib/okx-api.ts` implements:

- HMAC-SHA256 signing over timestamp + method + exact request path + body
- server environment credential loading
- constant-time quote-proxy authorization
- hard streaming request limits
- normalized and bounded quote validation

Routes:

- `GET /api/okx/chains` — validates and caches supported-chain readiness data
- `POST /api/okx/quote` — bearer-protected quote forwarding; no swap execution

### Execution boundary

Current implementation stops at authenticated discovery and quote infrastructure. Future execution must preserve this order:

1. Resolve canonical chain and asset identifiers.
2. Build an immutable trade intent.
3. Fetch and validate an OKX route.
4. Evaluate liquidity, price impact, token, bridge, and route risk.
5. Apply the stored agent policy.
6. Simulate the exact transaction.
7. Request wallet approval or verify delegated authority.
8. Broadcast and monitor finality.
9. Reconcile balances, cost basis, fees, and PnL.

## Trust boundaries

```text
Browser
  ├── user policy
  ├── OKX Wallet provider
  └── simulated dashboard state
        │
        ▼
Next.js server
  ├── proxy authorization
  ├── input normalization and limits
  ├── OKX API credentials
  └── signed upstream request
        │
        ▼
OKX Onchain OS / DEX API
```

Secrets are server-only. Wallet private keys are never accepted. Browser state is untrusted and revalidated at each server boundary.

## Multichain model

Assets must be identified by chain namespace, chain index, contract or native-token identifier, decimals, and symbol. Symbols alone are never sufficient. Same-chain swaps and cross-chain routes are distinct risk classes; cross-chain execution requires explicit bridge, destination-gas, timeout, and recovery handling.

## Quality gates

CI runs:

```bash
npm test
npm run typecheck
npm run build
```

A live integration test additionally requires temporary OKX credentials and must never print them or persist them in artifacts.
