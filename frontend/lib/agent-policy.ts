export type ExecutionMode = 'observe' | 'approval' | 'guarded';
export type StrategyId = 'conservative' | 'balanced' | 'aggressive' | 'custom';

export type AgentPolicy = {
  version: 1;
  name: string;
  strategy: StrategyId;
  executionMode: ExecutionMode;
  maxTradeUsd: number;
  dailyNotionalLimitUsd: number;
  dailyLossLimitUsd: number;
  maxPortfolioExposurePct: number;
  stopLossPct: number;
  takeProfitPct: number;
  maxSlippagePct: number;
  maxTradesPerDay: number;
  minimumLiquidityUsd: number;
  allowedChains: string[];
  allowedAssets: string[];
  mevProtection: boolean;
  simulateBeforeExecution: boolean;
};

export const POLICY_PRESETS: Record<Exclude<StrategyId, 'custom'>, AgentPolicy> = {
  conservative: {
    version: 1, name: 'Capital Shield', strategy: 'conservative', executionMode: 'approval',
    maxTradeUsd: 250, dailyNotionalLimitUsd: 1000, dailyLossLimitUsd: 50,
    maxPortfolioExposurePct: 20, stopLossPct: 3, takeProfitPct: 7,
    maxSlippagePct: 0.3, maxTradesPerDay: 4, minimumLiquidityUsd: 500000,
    allowedChains: ['Ethereum', 'Solana', 'Base'], allowedAssets: ['USDC', 'USDT', 'ETH', 'SOL'],
    mevProtection: true, simulateBeforeExecution: true,
  },
  balanced: {
    version: 1, name: 'Balanced Operator', strategy: 'balanced', executionMode: 'approval',
    maxTradeUsd: 750, dailyNotionalLimitUsd: 5000, dailyLossLimitUsd: 250,
    maxPortfolioExposurePct: 40, stopLossPct: 6, takeProfitPct: 14,
    maxSlippagePct: 0.7, maxTradesPerDay: 12, minimumLiquidityUsd: 150000,
    allowedChains: ['Ethereum', 'Solana', 'Base', 'Arbitrum'], allowedAssets: ['USDC', 'USDT', 'ETH', 'SOL', 'BTC'],
    mevProtection: true, simulateBeforeExecution: true,
  },
  aggressive: {
    version: 1, name: 'Momentum Hunter', strategy: 'aggressive', executionMode: 'guarded',
    maxTradeUsd: 2500, dailyNotionalLimitUsd: 20000, dailyLossLimitUsd: 1000,
    maxPortfolioExposurePct: 75, stopLossPct: 12, takeProfitPct: 28,
    maxSlippagePct: 2, maxTradesPerDay: 30, minimumLiquidityUsd: 50000,
    allowedChains: ['Ethereum', 'Solana', 'Base', 'Arbitrum', 'Polygon', 'BSC'], allowedAssets: ['USDC', 'USDT', 'ETH', 'SOL', 'BTC', 'OKB'],
    mevProtection: true, simulateBeforeExecution: true,
  },
};

export const DEFAULT_POLICY = POLICY_PRESETS.balanced;

const SUPPORTED_CHAINS = new Set(['Ethereum', 'Solana', 'Base', 'Arbitrum', 'Polygon', 'BSC']);
const EXECUTION_MODES = new Set<ExecutionMode>(['observe', 'approval', 'guarded']);
const STRATEGIES = new Set<StrategyId>(['conservative', 'balanced', 'aggressive', 'custom']);
const NUMERIC_KEYS: Array<keyof AgentPolicy> = [
  'maxTradeUsd', 'dailyNotionalLimitUsd', 'dailyLossLimitUsd',
  'maxPortfolioExposurePct', 'stopLossPct', 'takeProfitPct',
  'maxSlippagePct', 'maxTradesPerDay', 'minimumLiquidityUsd',
];

export function validatePolicy(candidate: unknown): string[] {
  if (!candidate || typeof candidate !== 'object') return ['Policy format is invalid.'];
  const policy = candidate as Partial<AgentPolicy>;
  const errors: string[] = [];
  const chains = Array.isArray(policy.allowedChains) ? policy.allowedChains : [];
  const assets = Array.isArray(policy.allowedAssets) ? policy.allowedAssets : [];
  const numbersValid = NUMERIC_KEYS.every(key => typeof policy[key] === 'number' && Number.isFinite(policy[key]));

  if (policy.version !== 1) errors.push('Policy version is unsupported.');
  if (!EXECUTION_MODES.has(policy.executionMode as ExecutionMode)) errors.push('Execution mode is invalid.');
  if (!STRATEGIES.has(policy.strategy as StrategyId)) errors.push('Strategy is invalid.');
  if (!numbersValid) errors.push('Policy contains invalid numeric limits.');
  if (!chains.length) errors.push('Select at least one chain.');
  if (chains.some(chain => typeof chain !== 'string' || !SUPPORTED_CHAINS.has(chain))) errors.push('Policy contains an unsupported chain.');
  if (!assets.length || assets.some(asset => typeof asset !== 'string' || !asset.trim())) errors.push('Select at least one allowed asset.');
  if (typeof policy.dailyLossLimitUsd !== 'number' || policy.dailyLossLimitUsd <= 0) errors.push('Daily loss limit must be greater than zero.');
  if (typeof policy.maxPortfolioExposurePct !== 'number' || policy.maxPortfolioExposurePct < 1 || policy.maxPortfolioExposurePct > 100) errors.push('Portfolio exposure must be between 1% and 100%.');
  if (typeof policy.stopLossPct !== 'number' || policy.stopLossPct <= 0 || policy.stopLossPct >= 25) errors.push('Stop loss must be below 25%.');
  if (typeof policy.takeProfitPct !== 'number' || policy.takeProfitPct <= 0 || policy.takeProfitPct > 200) errors.push('Take profit must be between 1% and 200%.');
  if (typeof policy.maxSlippagePct !== 'number' || policy.maxSlippagePct <= 0 || policy.maxSlippagePct > 5) errors.push('Maximum slippage must not exceed 5%.');
  if (typeof policy.maxTradesPerDay !== 'number' || !Number.isInteger(policy.maxTradesPerDay) || policy.maxTradesPerDay < 1 || policy.maxTradesPerDay > 100) errors.push('Trades per day must be between 1 and 100.');
  if (typeof policy.minimumLiquidityUsd !== 'number' || policy.minimumLiquidityUsd < 10_000) errors.push('Minimum liquidity must be at least $10,000.');
  if (typeof policy.maxTradeUsd === 'number' && typeof policy.dailyNotionalLimitUsd === 'number' && policy.maxTradeUsd > policy.dailyNotionalLimitUsd) errors.push('Maximum trade size cannot exceed the daily notional limit.');
  if (typeof policy.maxTradeUsd !== 'number' || typeof policy.dailyNotionalLimitUsd !== 'number' || policy.maxTradeUsd <= 0 || policy.dailyNotionalLimitUsd <= 0) errors.push('Trade limits must be greater than zero.');
  if (typeof policy.name !== 'string' || !policy.name.trim()) errors.push('Policy name is required.');
  if (typeof policy.mevProtection !== 'boolean' || typeof policy.simulateBeforeExecution !== 'boolean') errors.push('Safety controls are invalid.');
  return [...new Set(errors)];
}

export function parsePolicy(raw: string): AgentPolicy | null {
  try {
    const candidate: unknown = JSON.parse(raw);
    return validatePolicy(candidate).length ? null : candidate as AgentPolicy;
  } catch {
    return null;
  }
}

export function calculateRiskScore(policy: AgentPolicy): number {
  const exposure = policy.maxPortfolioExposurePct * 0.35;
  const loss = Math.min(25, (policy.dailyLossLimitUsd / Math.max(policy.dailyNotionalLimitUsd, 1)) * 100);
  const execution = policy.executionMode === 'guarded' ? 18 : policy.executionMode === 'approval' ? 6 : 0;
  const slippage = Math.min(15, policy.maxSlippagePct * 5);
  const frequency = Math.min(10, policy.maxTradesPerDay / 3);
  return Math.max(0, Math.min(100, Math.round(exposure + loss + execution + slippage + frequency)));
}
