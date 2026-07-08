# Architecture — OKX MicroMarket Agent

Autonomous Agent Service Provider for micro prediction markets on Solana, built for the OKX AI Genesis Hackathon.

## Components

- **program/** — Anchor workspace (Solana on-chain program `micropm`)
  - `programs/micropm/src/lib.rs` — market create / bet / settle / claim / cancel instructions
  - `client/` — TypeScript SDK (`MicroPmManager`, `TxOddsClient`)
  - `tests/micropm.ts` — Anchor integration tests
- **frontend/** — Next.js dashboard (wallet connect, live odds feed, market cards)
- **scripts/simulation.js** — pure-JS logic simulation (22/22 passing, no chain needed)
- **docs/** — this file

## Flow

1. Agent creates a micro market (15s–5min window) from a TxODDS fixture.
2. Bettors trade YES/NO; vault holds USDT.
3. TxODDS oracle streams odds; market settles when window closes + Merkle proof.
4. Winners claim proportional payout; creator can cancel before start.

## Local dev

```
npm run program:build   # build Anchor program
npm run program:test    # run program tests
npm run frontend        # launch dashboard
npm run simulation      # run logic simulation
```
