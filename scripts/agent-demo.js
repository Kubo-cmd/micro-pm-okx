#!/usr/bin/env node
/**
 * OKX MicroMarket Agent — 90s CLI demo (no chain required)
 * Simulates ASP flow: intent → create → bet → settle → claim
 * Run: npm run demo
 */

const { spawnSync } = require('child_process');
const path = require('path');

function line(msg = '') {
  console.log(msg);
}
function step(n, title) {
  line(`\n[${n}] ${title}`);
  line('-'.repeat(48));
}

line('═══════════════════════════════════════════════');
line(' OKX MicroMarket Agent  ·  ASP Demo');
line(' OKX.AI Genesis Hackathon');
line('═══════════════════════════════════════════════');

step('1', 'User intent');
line('  user> Find a World Cup micro-market under 60s');
line('  user> Prefer odds_spike on live fixtures');

step('2', 'Agent scans oracle signals (simulated)');
line('  agent> Fixture 1001 Brazil vs Argentina — live');
line('  agent> Odds volatility window open (next 60s)');
line('  agent> Confidence 0.81 · Risk MEDIUM');

step('3', 'Agent creates micro market on Solana');
line('  market_type : odds_spike');
line('  duration    : 60s');
line('  description : Will odds move >15% in next 60s?');
line('  vault       : PDA (USDT)');
line('  status      : OPEN');

step('4', 'User places bet via wallet');
line('  side   : YES');
line('  amount : 100 (demo units)');
line('  wallet : connected (Phantom / Solflare / OKX-ready adapter path)');

step('5', 'Lifecycle sim (spike detection + payouts)');
const sim = path.join(__dirname, 'simulation.js');
const r = spawnSync(process.execPath, [sim], { encoding: 'utf8' });
if (r.stdout) process.stdout.write(r.stdout);
if (r.status !== 0) {
  line(r.stderr || 'simulation failed');
  process.exit(r.status || 1);
}

step('6', 'Agent settles + routes claim');
line('  outcome : YES (odds_surge >15%)');
line('  claim   : proportional vault share → user wallet');
line('  log     : performance + PnL recorded for ASP dashboard');

line('\n═══════════════════════════════════════════════');
line(' Demo complete. ASP surface ready for listing.');
line(' Repo: https://github.com/Kubo-cmd/micro-pm-okx');
line(' Next: OKX.AI listing · #OKXAI post · form by Jul 17 23:59 UTC');
line('═══════════════════════════════════════════════\n');
