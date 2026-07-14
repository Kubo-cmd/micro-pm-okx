import { describe, expect, it } from 'vitest';
import {
  DEFAULT_POLICY,
  POLICY_PRESETS,
  calculateRiskScore,
  parsePolicy,
  validatePolicy,
} from './agent-policy';

describe('agent policy', () => {
  it('accepts the safe default policy', () => {
    expect(validatePolicy(DEFAULT_POLICY)).toEqual([]);
  });

  it('rejects unsafe or internally inconsistent limits', () => {
    const errors = validatePolicy({
      ...DEFAULT_POLICY,
      maxTradeUsd: 15_000,
      dailyLossLimitUsd: 0,
      maxPortfolioExposurePct: 101,
      stopLossPct: 30,
      maxSlippagePct: 8,
      allowedChains: [],
    });

    expect(errors).toContain('Select at least one chain.');
    expect(errors).toContain('Daily loss limit must be greater than zero.');
    expect(errors).toContain('Portfolio exposure must be between 1% and 100%.');
    expect(errors).toContain('Stop loss must be below 25%.');
    expect(errors).toContain('Maximum slippage must not exceed 5%.');
    expect(errors).toContain('Maximum trade size cannot exceed the daily notional limit.');
  });

  it('scores aggressive autonomy as riskier than guarded manual approval', () => {
    const guarded = calculateRiskScore(DEFAULT_POLICY);
    const aggressive = calculateRiskScore(POLICY_PRESETS.aggressive);

    expect(aggressive).toBeGreaterThan(guarded);
    expect(guarded).toBeLessThanOrEqual(40);
  });

  it('keeps the conservative preset approval-gated and tightly bounded', () => {
    const policy = POLICY_PRESETS.conservative;

    expect(policy.executionMode).toBe('approval');
    expect(policy.maxPortfolioExposurePct).toBeLessThanOrEqual(20);
    expect(policy.maxSlippagePct).toBeLessThanOrEqual(0.5);
    expect(validatePolicy(policy)).toEqual([]);
  });

  it('rejects malformed and incompatible persisted policies without throwing', () => {
    expect(parsePolicy('{"version":1}')).toBeNull();
    expect(parsePolicy('{"version":2}')).toBeNull();
    expect(parsePolicy('not json')).toBeNull();
    expect(() => validatePolicy({ version: 1 } as never)).not.toThrow();
  });

  it('rejects non-finite numbers, unknown enums, chains, and empty assets', () => {
    const malformed = {
      ...DEFAULT_POLICY,
      executionMode: 'unlimited',
      strategy: 'oracle',
      maxTradeUsd: Number.NaN,
      takeProfitPct: 0,
      maxTradesPerDay: 0,
      minimumLiquidityUsd: -1,
      allowedChains: ['UnknownChain'],
      allowedAssets: [],
    } as never;

    const errors = validatePolicy(malformed);
    expect(errors).toContain('Policy contains invalid numeric limits.');
    expect(errors).toContain('Execution mode is invalid.');
    expect(errors).toContain('Strategy is invalid.');
    expect(errors).toContain('Policy contains an unsupported chain.');
    expect(errors).toContain('Select at least one allowed asset.');
  });
});
