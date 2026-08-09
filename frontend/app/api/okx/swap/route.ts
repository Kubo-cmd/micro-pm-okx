import { NextRequest, NextResponse } from 'next/server';
import { buildOkxHeaders, credentialsFromEnv, isAuthorizedProxyRequest, readJsonBodyLimited, validateSwapRequest } from '@/lib/okx-api';
import { analyzeRouteRisk } from '@/lib/route-risk';

// Roadmap item 5: wallet-approved swap construction.
// This route ONLY assembles the unsigned transaction payload from OKX DEX.
// It never signs, never broadcasts, and never touches a private key.
// Signing happens in the user's OKX Wallet after explicit approval.
export async function POST(request: NextRequest) {
  if (!isAuthorizedProxyRequest(request.headers.get('authorization'), process.env.OKX_DEX_PROXY_TOKEN)) {
    return NextResponse.json({ error: 'Swap construction access denied.' }, { status: 401 });
  }
  const credentials = credentialsFromEnv(process.env);
  if (!credentials) return NextResponse.json({ configured: false, error: 'OKX DEX server credentials are not configured.' }, { status: 503 });

  let body: unknown;
  try { body = await readJsonBodyLimited(request.body, 4096); } catch (error) {
    const oversized = error instanceof Error && error.message.includes('too large');
    return NextResponse.json({ error: oversized ? 'Request body is too large.' : 'Request body must be valid JSON.' }, { status: oversized ? 413 : 400 });
  }
  const validation = validateSwapRequest(body);
  if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 400 });
  const swap = validation.value;

  const params = new URLSearchParams({
    amount: swap.amount,
    chainIndex: swap.chainIndex,
    fromTokenAddress: swap.fromTokenAddress,
    toTokenAddress: swap.toTokenAddress,
    userWalletAddress: swap.userWalletAddress,
    ...(swap.slippagePercent === undefined ? {} : { slippagePercent: swap.slippagePercent }),
  });
  const requestPath = `/api/v6/dex/aggregator/swap?${params.toString()}`;
  try {
    const response = await fetch(`https://web3.okx.com${requestPath}`, {
      headers: buildOkxHeaders(credentials, 'GET', requestPath),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const payload: unknown = await response.json();
    const envelope = payload as { code?: unknown; data?: unknown };
    if (!response.ok || envelope.code !== '0' || !Array.isArray(envelope.data) || envelope.data.length === 0) {
      return NextResponse.json({ error: 'OKX DEX did not return a usable swap payload.' }, { status: 502 });
    }
    // Policy-gated: refuse to assemble an unsigned tx for a high-risk route.
    const risk = analyzeRouteRisk(envelope.data);
    if (risk.grade === 'high') {
      return NextResponse.json({ error: 'Route rejected by risk policy.', risk }, { status: 422 });
    }
    // Return the unsigned tx data verbatim. The client presents it to the
    // connected wallet for user-approved signing — never auto-executed.
    return NextResponse.json({ unsigned: true, requiresWalletApproval: true, risk, ...(payload as object) });
  } catch {
    return NextResponse.json({ error: 'OKX DEX swap construction request failed.' }, { status: 502 });
  }
}
