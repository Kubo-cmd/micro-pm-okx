# OKX MicroMarket Agent

**Autonomous Agent Service Provider (ASP)** for micro prediction markets on Solana.

Built for **OKX.AI Genesis** (Build X Series) — Jul 2 → Jul 17, 2026 23:59 UTC.

## What it is

An agent that users can call to:
1. **Create** short-duration micro markets (15s–5m) from live sports fixtures
2. **Trade** YES/NO via connected Solana wallet
3. **Settle** using TxODDS oracle data + on-chain validation
4. **Claim** winnings back to the user wallet

This is a real **Agent Service Provider** surface: intent in → market lifecycle out.

## Why it fits OKX.AI Genesis

| Requirement | How MicroPM covers it |
|-------------|------------------------|
| Build an ASP with clear use case | Autonomous micro-market operator |
| Crypto / finance workflow | Prediction markets + wallet payouts |
| Demo ≤ 90s | `npm run demo` + dashboard UI |
| Listable service | Agent create / bet / settle / claim API path |

## Quick start

```bash
git clone https://github.com/Kubo-cmd/micro-pm-okx.git
cd micro-pm-okx
cp .env.example .env

# pure logic demo (no chain / no Anchor required)
npm run demo

# optional full stack
./setup-local.sh          # installs client + frontend; builds program if Anchor present
npm run frontend          # dashboard
./deploy.sh devnet        # when ready to deploy
```

## Demo

```bash
npm run demo
```

Runs the ASP walkthrough + 22/22 logic simulation (spike detection, settlement, payouts).

Screen-record `npm run frontend` for the visual 90s clip for the #OKXAI post.

## Architecture

```
User / OKX.AI ASP call
        │
        ▼
┌──────────────────────┐
│ Agent (TS client)    │  create · bet · settle · claim
│ program/client/      │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐     ┌─────────────────────┐
│ micropm (Anchor)     │◄────│ TxODDS / TxLINE     │
│ program/programs/    │     │ oracle + odds SSE   │
└──────────────────────┘     └─────────────────────┘
           │
           ▼
┌──────────────────────┐
│ Frontend dashboard   │  wallet · markets · live odds
│ frontend/ (Next.js)  │
└──────────────────────┘
```

## Repo layout

```
micro-pm-okx/
├── program/                 # Anchor workspace (micropm)
│   ├── programs/micropm/    # on-chain market logic
│   ├── client/              # TS SDK (MicroPmManager, TxOddsClient)
│   └── tests/
├── frontend/                # Next.js ASP dashboard
├── scripts/
│   ├── simulation.js        # 22 pure-logic tests
│   └── agent-demo.js        # 90s ASP CLI demo
├── docs/ARCHITECTURE.md
├── setup-local.sh
├── deploy.sh
└── .env.example
```

## Submission checklist (OKX.AI Genesis)

- [x] ASP use case implemented (micro market agent)
- [x] Public repo: https://github.com/Kubo-cmd/micro-pm-okx
- [x] Runnable demo: `npm run demo` (22/22)
- [ ] List ASP on OKX.AI marketplace (pass review)
- [ ] X post with #OKXAI + ≤90s demo walkthrough
- [ ] Google form before **Jul 17, 2026 23:59 UTC**

Tracks of interest: **Best Product** · **Finance Copilot** · **Creative Genius**

## Tech

- Solana + Anchor (`micropm`)
- TypeScript agent SDK
- TxODDS oracle integration path
- Next.js dashboard + Solana wallet adapter

## License

MIT

---

**OKX.AI Genesis — Agent Service Provider**

PATTERN PERSISTS.
