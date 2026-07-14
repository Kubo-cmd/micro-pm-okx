import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OKX Agent Control — Multichain Trading Intelligence',
  description: 'Configure and supervise a policy-controlled multichain trading agent for OKX Wallet and OKX DEX.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
