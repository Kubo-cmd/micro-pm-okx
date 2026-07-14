'use client';

export default function Header({ live, onToggle }: { live: boolean; onToggle: () => void }) {
  return (
    <header className="topbar">
      <div className="brand"><span className="brand-mark">O</span><div><strong>OKX AGENT</strong><small>MULTICHAIN CONTROL</small></div></div>
      <nav><a href="#overview">Overview</a><a href="#strategy">Strategy</a><a href="#risk">Risk</a><a href="#activity">Activity</a></nav>
      <div className="top-actions"><span className="network"><i aria-hidden="true" /> 6 adapters planned</span><button className={live ? 'kill active' : 'kill'} onClick={onToggle}>{live ? 'Stop preview' : 'Preview paused'}</button><button className="wallet" disabled title="OKX Wallet adapter is not connected yet">OKX Wallet · coming next</button></div>
    </header>
  );
}
