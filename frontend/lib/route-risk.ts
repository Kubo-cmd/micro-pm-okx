// Roadmap item 4: route-risk analysis for OKX DEX quotes.
// Pure functions over the decoded quote payload — no network, no keys.
// A quote is scored on hop depth, price impact, and slippage bounds.

export type RouteRisk = {
  score: number;            // 0 (safe) .. 100 (dangerous)
  grade: 'low' | 'medium' | 'high';
  flags: string[];
  hopCount: number;
  priceImpactPct: number | null;
};

type UnknownRecord = Record<string, unknown>;

const asNumber = (v: unknown): number | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
};

// Walk the nested OKX route tree (quoteRouteList / dexRouterList) and count hops.
function countHops(node: unknown): number {
  if (!node || typeof node !== 'object') return 0;
  if (Array.isArray(node)) return node.reduce((sum, child) => sum + countHops(child), 0);
  const rec = node as UnknownRecord;
  let hops = 0;
  // A swap action inside a sub-route counts as one hop.
  if (typeof rec.dex === 'string' || typeof rec.dexName === 'string' || rec.type === 'swap') hops = 1;
  for (const value of Object.values(rec)) {
    if (value && typeof value === 'object') hops += countHops(value);
  }
  return hops;
}

export function analyzeRouteRisk(quoteData: unknown): RouteRisk {
  const flags: string[] = [];
  const record = (Array.isArray(quoteData) ? quoteData[0] : quoteData) as UnknownRecord | undefined;
  if (!record || typeof record !== 'object') {
    return { score: 100, grade: 'high', flags: ['unparseable_quote'], hopCount: 0, priceImpactPct: null };
  }

  const hopCount = countHops(record);
  const priceImpactPct =
    asNumber(record.priceImpactPercent) ??
    asNumber(record.priceImpact) ??
    asNumber(record.estimatePriceImpact);

  let score = 0;

  if (hopCount === 0) flags.push('no_route_found');
  if (hopCount > 2) { score += Math.min(40, (hopCount - 2) * 15); flags.push(`deep_route_${hopCount}_hops`); }

  if (priceImpactPct !== null) {
    const impact = Math.abs(priceImpactPct);
    if (impact > 5) { score += 50; flags.push(`severe_price_impact_${impact.toFixed(2)}pct`); }
    else if (impact > 2) { score += 25; flags.push(`high_price_impact_${impact.toFixed(2)}pct`); }
    else if (impact > 0.5) { score += 10; flags.push(`moderate_price_impact_${impact.toFixed(2)}pct`); }
  } else {
    flags.push('price_impact_unavailable');
  }

  const gasUsd = asNumber(record.tradeFee) ?? asNumber(record.gasFeeUsd);
  const toAmount = asNumber(record.toTokenAmount);
  if (toAmount !== null && toAmount <= 0) { score += 40; flags.push('zero_output'); }
  if (gasUsd !== null && gasUsd > 50) { score += 10; flags.push('high_gas'); }

  score = Math.max(0, Math.min(100, score));
  const grade: RouteRisk['grade'] = score >= 50 ? 'high' : score >= 20 ? 'medium' : 'low';
  return { score, grade, flags, hopCount, priceImpactPct };
}
