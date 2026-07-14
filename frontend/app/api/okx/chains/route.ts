import { NextResponse } from 'next/server';
import { buildOkxHeaders, credentialsFromEnv } from '@/lib/okx-api';

const requestPath = '/api/v6/dex/aggregator/supported/chain';
const CACHE_MS = 60 * 60 * 1000;
let cache: { chains: unknown[]; expiresAt: number } | null = null;

type OkxEnvelope = { code?: unknown; data?: unknown };

export async function GET() {
  const credentials = credentialsFromEnv(process.env);
  if (!credentials) return NextResponse.json({ configured: false, chains: [], message: 'OKX DEX server credentials are not configured.' }, { status: 503 });
  if (cache && cache.expiresAt > Date.now()) return NextResponse.json({ configured: true, chains: cache.chains, cached: true });

  try {
    const response = await fetch(`https://web3.okx.com${requestPath}`, {
      headers: buildOkxHeaders(credentials, 'GET', requestPath),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const payload: OkxEnvelope = await response.json();
    if (!response.ok || payload.code !== '0' || !Array.isArray(payload.data) || payload.data.length === 0) {
      return NextResponse.json({ configured: true, error: 'OKX DEX did not return usable supported-chain data.' }, { status: 502 });
    }
    cache = { chains: payload.data, expiresAt: Date.now() + CACHE_MS };
    return NextResponse.json({ configured: true, chains: payload.data, cached: false });
  } catch {
    return NextResponse.json({ configured: true, error: 'OKX DEX supported-chain request failed.' }, { status: 502 });
  }
}
