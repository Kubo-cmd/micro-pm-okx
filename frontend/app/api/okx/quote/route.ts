import { NextRequest, NextResponse } from 'next/server';
import { buildOkxHeaders, credentialsFromEnv, isAuthorizedProxyRequest, readJsonBodyLimited, validateQuoteRequest } from '@/lib/okx-api';
import { analyzeRouteRisk } from '@/lib/route-risk';

export async function POST(request: NextRequest) {
  if (!isAuthorizedProxyRequest(request.headers.get('authorization'), process.env.OKX_DEX_PROXY_TOKEN)) {
    return NextResponse.json({ error: 'Quote proxy access denied.' }, { status: 401 });
  }
  const credentials = credentialsFromEnv(process.env);
  if (!credentials) return NextResponse.json({ configured: false, error: 'OKX DEX server credentials are not configured.' }, { status: 503 });

  let body: unknown;
  try { body = await readJsonBodyLimited(request.body, 4096); } catch (error) {
    const oversized = error instanceof Error && error.message.includes('too large');
    return NextResponse.json({ error: oversized ? 'Request body is too large.' : 'Request body must be valid JSON.' }, { status: oversized ? 413 : 400 });
  }
  const validation = validateQuoteRequest(body);
  if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 400 });
  const quote = validation.value;

  const params = new URLSearchParams({
    amount: String(quote.amount),
    chainIndex: String(quote.chainIndex),
    fromTokenAddress: String(quote.fromTokenAddress),
    toTokenAddress: String(quote.toTokenAddress),
    ...(quote.slippagePercent === undefined ? {} : { slippagePercent: String(quote.slippagePercent) }),
  });
  const requestPath = `/api/v6/dex/aggregator/quote?${params.toString()}`;
  try {
    const response = await fetch(`https://web3.okx.com${requestPath}`, {
      headers: buildOkxHeaders(credentials, 'GET', requestPath),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const payload: unknown = await response.json();
    const envelope = payload as { code?: unknown; data?: unknown };
    if (!response.ok || envelope.code !== '0' || !Array.isArray(envelope.data)) return NextResponse.json({ error: 'OKX DEX did not return a usable quote.' }, { status: 502 });
    return NextResponse.json({ ...(payload as object), risk: analyzeRouteRisk(envelope.data) });
  } catch {
    return NextResponse.json({ error: 'OKX DEX quote request failed.' }, { status: 502 });
  }
}
