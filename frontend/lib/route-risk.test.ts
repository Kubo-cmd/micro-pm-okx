import { describe, expect, it } from 'vitest';
import { analyzeRouteRisk } from './route-risk';

describe('route risk analysis', () => {
  it('flags unparseable payloads as high risk', () => {
    const risk = analyzeRouteRisk(null);
    expect(risk.grade).toBe('high');
    expect(risk.score).toBe(100);
    expect(risk.flags).toContain('unparseable_quote');
  });

  it('scores a clean single-hop low-impact quote as low risk', () => {
    const quote = {
      toTokenAmount: '995000',
      priceImpactPercent: '0.12',
      tradeFee: '2.50',
      quoteRouteList: [{ subRouterList: [{ dex: 'uniswap' }] }],
    };
    const risk = analyzeRouteRisk(quote);
    expect(risk.grade).toBe('low');
    expect(risk.hopCount).toBe(1);
    expect(risk.priceImpactPct).toBeCloseTo(0.12);
    expect(risk.flags).toHaveLength(0);
  });

  it('penalizes deep multi-hop routes', () => {
    const quote = {
      toTokenAmount: '100',
      priceImpactPercent: '0.2',
      quoteRouteList: [{ subRouterList: [{ dex: 'a' }, { dex: 'b' }, { dex: 'c' }, { dex: 'd' }] }],
    };
    const risk = analyzeRouteRisk(quote);
    expect(risk.hopCount).toBe(4);
    expect(risk.flags).toContain('deep_route_4_hops');
    expect(risk.score).toBeGreaterThanOrEqual(30);
  });

  it('flags severe price impact as high risk', () => {
    const risk = analyzeRouteRisk({ toTokenAmount: '100', priceImpactPercent: '8.5' });
    expect(risk.grade).toBe('high');
    expect(risk.flags.some((f) => f.startsWith('severe_price_impact'))).toBe(true);
  });

  it('flags zero-output quotes', () => {
    const risk = analyzeRouteRisk({ toTokenAmount: '0', priceImpactPercent: '0.1' });
    expect(risk.flags).toContain('zero_output');
  });

  it('handles array-wrapped OKX envelopes', () => {
    const risk = analyzeRouteRisk([{ toTokenAmount: '100', priceImpactPercent: '0.3', quoteRouteList: [] }]);
    expect(risk.hopCount).toBe(0);
    expect(risk.flags).toContain('no_route_found');
  });
});
