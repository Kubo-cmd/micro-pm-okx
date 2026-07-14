'use client';

export default function Header({
  live,
  walletLabel,
  walletAvailable,
  walletBusy,
  dexStatus,
  onToggle,
  onConnectWallet,
}: {
  live: boolean;
  walletLabel: string;
  walletAvailable: boolean;
  walletBusy: boolean;
  dexStatus: 'checking' | 'configured' | 'credentials-required' | 'unavailable';
  onToggle: () => void;
  onConnectWallet: () => void;
}) {
  const dexLabel = dexStatus === 'configured' ? 'OKX DEX connected' : dexStatus === 'credentials-required' ? 'OKX DEX credentials needed' : dexStatus === 'unavailable' ? 'OKX DEX unavailable' : 'Checking OKX DEX…';
  return (
    <header className="topbar">
      <div className="brand"><span className="brand-mark">O</span><div><strong>OKX AGENT</strong><small>MULTICHAIN CONTROL</small></div></div>
      <nav><a href="#overview">Overview</a><a href="#strategy">Strategy</a><a href="#risk">Risk</a><a href="#activity">Activity</a></nav>
      <div className="top-actions">
        <span className="network"><i aria-hidden="true" /> {dexLabel}</span>
        <button className={live ? 'kill active' : 'kill'} onClick={onToggle}>{live ? 'Stop preview' : 'Preview paused'}</button>
        <button className="wallet" disabled={!walletAvailable || walletBusy} onClick={onConnectWallet} title={walletAvailable ? 'Connect using the injected OKX Wallet provider' : 'Install the OKX Wallet browser extension to connect'}>
          {walletBusy ? 'Connecting…' : walletLabel}
        </button>
      </div>
    </header>
  );
}
