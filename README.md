# OKX Autonomous Multichain AI

A policy-controlled trading agent for discovering, evaluating, and executing spot opportunities across OKX Wallet and OKX Onchain OS-supported networks.

The project is being built around one principle: **the agent may reason autonomously, but it only acts inside explicit user-owned risk boundaries.**

## Current status

The current `main` branch contains the product foundation:

- Customizable agent strategy and risk-policy dashboard
- Observe, approval-gated, and guarded-autonomy modes
- Chain and asset allowlists
- Trade-size, exposure, loss, slippage, frequency, liquidity, stop-loss, and take-profit limits
- Versioned policy validation and local persistence
- Injected OKX Wallet EVM discovery and account connection
- Wallet account, network, and disconnect state handling
- Server-side OKX Onchain OS v6 authentication
- Cached supported-chain readiness endpoint
- Bearer-protected quote proxy with bounded streaming input
- Exact normalized quote validation and OKX response-envelope checks

Real swap signing and autonomous execution are **not enabled yet**. The interface labels simulated data and unavailable integrations explicitly.

## Product direction

The target lifecycle is:

```text
User mandate
    ↓
Intent + strategy engine
    ↓
Market and portfolio analysis
    ↓
Deterministic risk-policy gate
    ↓
OKX route discovery and quote validation
    ↓
Simulation
    ↓
Wallet approval or bounded delegated execution
    ↓
Transaction monitoring, accounting, and exit management
```

The system is chain-agnostic by design. Strategy code should operate on normalized assets, quotes, policies, and execution results rather than embedding EVM, Solana, or other chain-specific behavior.

## Safety model

- OKX API credentials stay server-side and must never use a `NEXT_PUBLIC_` prefix.
- The quote proxy requires a separate bearer token.
- Quote bodies are read through a hard byte limit, including chunked requests.
- Inputs are normalized and bounded before signing an upstream request.
- Wallet accounts remain the signing authority unless a future delegated policy explicitly permits otherwise.
- Invalid policy changes automatically stop a running preview.
- No private keys belong in this repository or browser storage.

## Quick start

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/Kubo-cmd/micro-pm-okx.git
cd micro-pm-okx
cp .env.example frontend/.env.local
npm run setup
npm run dev
```

Open http://localhost:3000.

## Environment

Configure these only when testing live OKX Onchain OS connectivity:

```dotenv
OKX_DEX_API_KEY=
OKX_DEX_SECRET_KEY=
OKX_DEX_PASSPHRASE=
OKX_DEX_PROJECT_ID=
OKX_DEX_PROXY_TOKEN=
```

Without credentials, the dashboard remains usable in safe preview mode and reports that DEX credentials are required.

## Commands

```bash
npm run dev        # start the control room
npm test           # policy, wallet, and OKX adapter tests
npm run typecheck  # strict TypeScript verification
npm run build      # production build
npm run verify     # tests + typecheck + build
npm run audit      # fail on high/critical production advisories
```

The current dependency graph reports two moderate PostCSS advisories inherited through Next.js. The audit command still prints them but fails only on high or critical findings while the project tracks a non-breaking upstream fix.

## Repository layout

```text
.
├── frontend/
│   ├── app/                 # dashboard and protected server routes
│   ├── components/          # control-room UI
│   └── lib/                 # policy, OKX API, and wallet adapters
├── docs/ARCHITECTURE.md
├── .github/workflows/ci.yml
└── .env.example
```

## Roadmap

1. Live supported-chain and token discovery
2. Read-only multichain portfolio aggregation
3. Real OKX DEX quote presentation
4. Transaction simulation and route-risk checks
5. Wallet-approved swap construction
6. Confirmation, accounting, and PnL tracking
7. Strategy workers and monitored exit rules
8. Carefully scoped guarded autonomy
9. Additional wallet families and cross-chain recovery flows

## License

MIT
