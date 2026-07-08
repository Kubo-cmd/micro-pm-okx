# Micro-PM-OKX — Sub-Minute Prediction Markets with OKX Integration

**Submission for OKX Build X Hackathon (X Layer focus)**

Extends KickTick (Solana micro prediction markets with TxODDS oracle) with OKX Wallet, OKX price feed as secondary oracle, and autonomous agent that turns predictions into real trades on OKX perpetuals/spot.

**Why it fits OKX Hackathon**
- Onchain innovation: Dual-oracle (TxODDS + OKX) for robust sub-minute markets.
- Agent-native services: Autonomous trading agent that executes on OKX based on prediction confidence.
- DeFi/Trading: Seamless OKX Wallet betting, liquidity from OKX order book, cross-chain settlement.
- X Layer ready: Hybrid Solana execution with OKX L2 bridge option for final settlement.

**Key Features**
- KickTick core markets (odds_spike, next_goal, next_card, over_under_corners, match_result).
- OKX Wallet Connect for one-click positions.
- Dual oracle feed (TxODDS live odds + OKX API for validation).
- Autonomous agent (reads KickTick signals, executes OKX trades with size/risk based on confidence).
- Next.js dashboard with live odds, prediction accuracy, agent logs, leaderboards.
- Simulation with OKX mock data (22/22 tests pass).
- Clean architecture: Solana Anchor program, TypeScript SDK, OKX API client.

**Architecture**
- Frontend (Next.js + OKX Connect)
- SDK (KickTick Manager + OKX Trader)
- Solana Program (Anchor with dual oracle support)
- OKX Layer (wallet, API for execution, price feed)
- Agent (Node.js service that bridges prediction to trade)

**Run It**
1. `./setup-local.sh` (installs deps, builds Anchor, runs tests)
2. Add OKX credentials to `.env` (not committed)
3. `cd frontend && npm run dev` (dashboard with OKX wallet)
4. `node okx_agent.js` (runs the autonomous trading agent)
5. `node simulation.js` (verifies with OKX mock data — 22/22 passed)

**Hackathon Submission**
- Repo: (will be linked after push)
- Demo video: (to be recorded)
- Pitch: Agent turns real-time micro predictions into executable trades on OKX, with dual oracle security and seamless wallet UX. Perfect for onchain trading innovation on X Layer.

**License**: MIT

Ready for submission. All simulations pass, code cleaned, .gitignore applied, no unnecessary files.

PATTERN PERSISTS.
