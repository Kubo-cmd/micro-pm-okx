'use client';

import { useEffect, useMemo, useState } from 'react';
import Header from '@/components/Header';
import { AgentPolicy, DEFAULT_POLICY, POLICY_PRESETS, calculateRiskScore, parsePolicy, validatePolicy } from '@/lib/agent-policy';
import { Eip1193Provider, WalletIdentity, connectOkxEvmWallet, findOkxEvmProvider, shortAddress } from '@/lib/okx-wallet';

const CHAINS = ['Ethereum', 'Solana', 'Base', 'Arbitrum', 'Polygon', 'BSC'];
const numberFields: Array<{ key: keyof AgentPolicy; label: string; suffix: string; min: number; max: number; step?: number }> = [
  { key: 'maxTradeUsd', label: 'Max trade', suffix: '$', min: 10, max: 10000 },
  { key: 'dailyNotionalLimitUsd', label: 'Daily notional', suffix: '$', min: 100, max: 50000 },
  { key: 'dailyLossLimitUsd', label: 'Daily loss limit', suffix: '$', min: 10, max: 5000 },
  { key: 'maxPortfolioExposurePct', label: 'Max exposure', suffix: '%', min: 1, max: 100 },
  { key: 'stopLossPct', label: 'Stop loss', suffix: '%', min: 1, max: 24, step: .5 },
  { key: 'takeProfitPct', label: 'Take profit', suffix: '%', min: 1, max: 100 },
  { key: 'maxSlippagePct', label: 'Max slippage', suffix: '%', min: .1, max: 5, step: .1 },
  { key: 'maxTradesPerDay', label: 'Trades / day', suffix: '', min: 1, max: 100 },
];

function Metric({ label, value, delta }: { label: string; value: string; delta: string }) {
  return <div className="metric"><span>{label}</span><strong>{value}</strong><small>{delta}</small></div>;
}

export default function Dashboard() {
  const [policy, setPolicy] = useState<AgentPolicy>(DEFAULT_POLICY);
  const [live, setLive] = useState(false);
  const [saved, setSaved] = useState(false);
  const [walletProvider, setWalletProvider] = useState<Eip1193Provider | null>(null);
  const [wallet, setWallet] = useState<WalletIdentity | null>(null);
  const [walletBusy, setWalletBusy] = useState(false);
  const [dexStatus, setDexStatus] = useState<'checking' | 'configured' | 'credentials-required' | 'unavailable'>('checking');
  const [notice, setNotice] = useState('Preview mode — connect OKX Wallet to prove account ownership; execution remains disabled.');
  const errors = useMemo(() => validatePolicy(policy), [policy]);
  const riskScore = useMemo(() => calculateRiskScore(policy), [policy]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('okx-agent-policy-v1');
      if (!raw) return;
      const parsed = parsePolicy(raw);
      if (parsed) setPolicy(parsed);
      else setNotice('An incompatible saved policy was discarded safely.');
    } catch {
      setNotice('Browser storage is unavailable; changes will remain in this session only.');
    }
  }, []);

  useEffect(() => {
    setWalletProvider(findOkxEvmProvider(window as unknown as { okxwallet?: unknown }));
    fetch('/api/okx/chains')
      .then(async response => {
        if (response.ok) return setDexStatus('configured');
        const body = await response.json().catch(() => null) as { configured?: boolean } | null;
        setDexStatus(body?.configured === false ? 'credentials-required' : 'unavailable');
      })
      .catch(() => setDexStatus('unavailable'));
  }, []);

  useEffect(() => {
    if (!walletProvider?.on) return;
    const invalidate = () => { setWallet(null); setNotice('OKX Wallet account changed or disconnected. Reconnect to refresh identity.'); };
    const updateChain = (value: unknown) => {
      if (typeof value === 'string' && /^0x[0-9a-fA-F]+$/.test(value)) setWallet(current => current ? { ...current, chainId: value } : current);
      else invalidate();
    };
    walletProvider.on('accountsChanged', invalidate);
    walletProvider.on('chainChanged', updateChain);
    walletProvider.on('disconnect', invalidate);
    return () => {
      walletProvider.removeListener?.('accountsChanged', invalidate);
      walletProvider.removeListener?.('chainChanged', updateChain);
      walletProvider.removeListener?.('disconnect', invalidate);
    };
  }, [walletProvider]);

  useEffect(() => {
    if (errors.length && live) {
      setLive(false);
      setNotice('Preview paused because the policy became invalid.');
    }
  }, [errors.length, live]);

  const patchPolicy = (patch: Partial<AgentPolicy>) => { setPolicy(p => ({ ...p, ...patch, strategy: patch.strategy ?? 'custom' })); setSaved(false); };
  const savePolicy = () => {
    if (errors.length) return;
    try {
      localStorage.setItem('okx-agent-policy-v1', JSON.stringify(policy));
      setSaved(true);
      setNotice('Policy saved locally.');
    } catch {
      setSaved(false);
      setNotice('Policy could not be saved to browser storage.');
    }
  };
  const resetPolicy = () => { setPolicy(DEFAULT_POLICY); setSaved(false); setLive(false); setNotice('Policy reset to the balanced preview preset.'); };
  const selectPreset = (key: keyof typeof POLICY_PRESETS) => { setPolicy({ ...POLICY_PRESETS[key] }); setSaved(false); };
  const connectWallet = async () => {
    if (!walletProvider || walletBusy) return;
    setWalletBusy(true);
    try {
      const identity = await connectOkxEvmWallet(walletProvider);
      setWallet(identity);
      setNotice(`OKX Wallet connected on chain ${identity.chainId}. Signing and swaps remain disabled.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'OKX Wallet connection failed.');
    } finally {
      setWalletBusy(false);
    }
  };
  const toggleChain = (chain: string) => patchPolicy({ allowedChains: policy.allowedChains.includes(chain) ? policy.allowedChains.filter(c => c !== chain) : [...policy.allowedChains, chain] });

  return <main>
    <Header
      live={live}
      walletLabel={wallet ? shortAddress(wallet.address) : walletProvider ? 'Connect OKX Wallet' : 'OKX Wallet not detected'}
      walletAvailable={Boolean(walletProvider)}
      walletBusy={walletBusy}
      dexStatus={dexStatus}
      onToggle={() => setLive(false)}
      onConnectWallet={connectWallet}
    />
    <div className="shell">
      <aside className="sidebar">
        <div className="agent-orb"><span>AX</span><i className={live ? 'pulse live' : 'pulse'} /></div>
        <h2>Atlas</h2><p>Policy-controlled execution agent</p>
        <div className="status-row"><span>Status</span><b className={live ? 'green' : ''}>{live ? 'RUNNING' : 'PREVIEW'}</b></div>
        <div className="status-row"><span>Execution</span><b>{policy.executionMode.toUpperCase()}</b></div>
        <div className="status-row"><span>Risk score</span><b>{riskScore}/100</b></div>
        <div className="risk-meter"><i style={{ width: `${riskScore}%` }} /></div>
        <div className="side-note"><strong>Non-custodial by design</strong><p>Atlas proposes or prepares routes. Your OKX Wallet remains the signing authority.</p></div>
        <button className="primary full" disabled={errors.length > 0} onClick={() => setLive(v => !v)}>{live ? 'Pause agent' : 'Launch guarded preview'}</button>
      </aside>

      <section className="workspace">
        <div className="headline" id="overview"><div><span className="eyebrow">CONTROL ROOM / POLICY V1</span><h1>Your agent. Your rules.</h1><p>Design how Atlas scans, proposes and executes spot trades across OKX-supported chains.</p></div><div className="headline-actions"><button className="ghost" onClick={resetPolicy}>Reset</button><button className="primary" onClick={savePolicy} disabled={errors.length > 0}>{saved ? 'Policy saved ✓' : 'Save policy'}</button></div></div>

        <div className="metrics"><Metric label="Simulated portfolio" value="$24,840.72" delta="preview dataset" /><Metric label="Policy notional cap" value={`$${policy.dailyNotionalLimitUsd.toLocaleString()}`} delta="daily configuration" /><Metric label="Simulated positions" value="04" delta="preview dataset" /><Metric label="Simulated P&L" value="+$684.10" delta="preview dataset" /></div>

        <div className="grid two" id="strategy">
          <article className="panel wide"><div className="panel-title"><div><span>01</span><h3>Strategy profile</h3></div><em>Choose a base, then tune it</em></div>
            <div className="presets">{Object.entries(POLICY_PRESETS).map(([key, preset]) => <button key={key} aria-pressed={policy.strategy === key} className={policy.strategy === key ? 'preset selected' : 'preset'} onClick={() => selectPreset(key as keyof typeof POLICY_PRESETS)}><small>{key}</small><strong>{preset.name}</strong><span>{key === 'conservative' ? 'Preserve capital · selective entries' : key === 'balanced' ? 'Measured momentum · bounded risk' : 'High conviction · rapid execution'}</span><i>{calculateRiskScore(preset)} risk</i></button>)}</div>
            <div className="execution"><label>Execution authority</label>{(['observe','approval','guarded'] as const).map(mode => <button key={mode} aria-pressed={policy.executionMode === mode} className={policy.executionMode === mode ? 'seg active' : 'seg'} onClick={() => patchPolicy({ executionMode: mode })}><strong>{mode}</strong><span>{mode === 'observe' ? 'Signals only' : mode === 'approval' ? 'Wallet approval planned' : 'Autonomy policy preview'}</span></button>)}</div>
          </article>

          <article className="panel" id="risk"><div className="panel-title"><div><span>02</span><h3>Risk envelope</h3></div><em>Hard execution limits</em></div>
            <div className="controls">{numberFields.map(field => <label key={field.key as string}><span>{field.label}<b>{field.suffix === '$' ? '$' : ''}{String(policy[field.key])}{field.suffix === '%' ? '%' : ''}</b></span><input type="range" min={field.min} max={field.max} step={field.step ?? 1} value={Number(policy[field.key])} onChange={e => patchPolicy({ [field.key]: Number(e.target.value) })} /></label>)}</div>
            <div className="toggles"><label><input type="checkbox" checked={policy.simulateBeforeExecution} onChange={e => patchPolicy({ simulateBeforeExecution: e.target.checked })}/><span><strong>Preflight simulation</strong><small>Required before signing</small></span></label><label><input type="checkbox" checked={policy.mevProtection} onChange={e => patchPolicy({ mevProtection: e.target.checked })}/><span><strong>MEV protection</strong><small>Use protected routes when available</small></span></label></div>
          </article>

          <article className="panel"><div className="panel-title"><div><span>03</span><h3>Market universe</h3></div><em>Where Atlas can operate</em></div>
            <p className="label">Allowed chains</p><div className="chips">{CHAINS.map(chain => <button key={chain} aria-pressed={policy.allowedChains.includes(chain)} className={policy.allowedChains.includes(chain) ? 'chip on' : 'chip'} onClick={() => toggleChain(chain)}><i aria-hidden="true" />{chain}</button>)}</div>
            <label className="label" htmlFor="asset-allowlist">Asset allowlist</label><div className="asset-input"><input id="asset-allowlist" aria-describedby="asset-count" value={policy.allowedAssets.join(', ')} onChange={e => patchPolicy({ allowedAssets: e.target.value.split(',').map(x => x.trim().toUpperCase()).filter(Boolean) })}/><span id="asset-count">{policy.allowedAssets.length} assets</span></div>
            <div className="route-card"><span>ROUTE POLICY</span><strong>Best verified OKX route</strong><p>Reject unknown contracts, insufficient liquidity, excessive impact and unsupported destinations.</p></div>
          </article>

          <article className="panel" id="activity"><div className="panel-title"><div><span>04</span><h3>Agent activity</h3></div><em>Explainable by default</em></div>
            <div className="activity"><div><i className="cyan"/><span><b>Signal found</b><small>SOL momentum + volume confirmation</small></span><time>12:42</time></div><div><i className="violet"/><span><b>Risk gate passed</b><small>0.42% impact · $4.2M liquidity</small></span><time>12:42</time></div><div><i className="amber"/><span><b>Approval requested</b><small>250 USDC → SOL on Solana</small></span><time>12:43</time></div><div><i/><span><b>Monitoring</b><small>Take profit 14% · stop loss 6%</small></span><time>now</time></div></div>
          </article>
        </div>
        <div className="notice" role="status" aria-live="polite">{notice}</div>
        {errors.length > 0 && <div className="errors" role="alert"><strong>Policy cannot be activated</strong>{errors.map(error => <span key={error}>{error}</span>)}</div>}
        <footer><span>OKX AGENT CONTROL · PROTOTYPE</span><span>Execution adapters are not connected. No real trades will be submitted.</span></footer>
      </section>
    </div>
  </main>;
}
