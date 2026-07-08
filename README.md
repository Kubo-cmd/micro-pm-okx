# OKX MicroMarket Agent

**Autonomous Agent Service Provider for Micro Prediction Markets on Solana with OKX Integration**

Built for the **OKX AI Genesis Hackathon**.

## Overview

OKX MicroMarket Agent is an **Agent Service Provider** that allows users to create, manage, and trade short-duration micro prediction markets directly through their OKX wallet.

The agent can autonomously:
- Create micro prediction markets
- Execute trades based on logic or signals
- Resolve markets using oracles
- Distribute winnings back to the user’s OKX wallet

## Key Features

- OKX Wallet connection & authentication
- Autonomous micro market creation (5 minutes – 2 hours)
- On-chain resolution and automatic payouts
- Transparent performance tracking
- Designed as a real **Agent Service Provider**

## Why This Matters for OKX

- Delivers a real **Agent Service Provider** (core focus of the hackathon)
- Shows practical agent use case with real OKX wallet integration
- Combines prediction markets + autonomous execution

## Tech Stack

- Solana + Anchor (Smart Contracts)
- TypeScript (Agent Logic)
- OKX Wallet Adapter

## Getting Started

```bash
git clone https://github.com/Kubo-cmd/micro-pm-okx.git
cd micro-pm-okx
npm install
cp .env.example .env
# Add your wallet key to .env
npm run demo
```

## Demo

[Demo Video – 90 seconds](https://youtu.be/placeholder-demo-link) (agent creating markets, OKX wallet bets, auto-resolution, performance dashboard)

## Roadmap

- [x] Core market creation & resolution
- [x] OKX wallet integration
- [x] Autonomous agent logic
- [x] Performance dashboard
- [ ] Revenue share model for agents

## License

MIT

---

**Submitted for OKX AI Genesis Hackathon — Agent Service Provider track.**

PATTERN PERSISTS.
