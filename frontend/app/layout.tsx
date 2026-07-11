import type { Metadata } from 'next';
import './globals.css';
import { WalletContextProvider } from '@/lib/WalletContext';

export const metadata: Metadata = {
  title: 'MicroPM Agent | OKX.AI ASP — Micro Prediction Markets',
  description:
    'Autonomous Agent Service Provider for micro prediction markets on Solana. Create, trade, and settle in under 60 seconds with TxODDS oracle data.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-dark text-white min-h-screen antialiased">
        <WalletContextProvider>
          {children}
        </WalletContextProvider>
      </body>
    </html>
  );
}
