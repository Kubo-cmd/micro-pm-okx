import { createHmac, timingSafeEqual } from 'node:crypto';

export type OkxCredentials = { apiKey: string; secretKey: string; passphrase: string; projectId?: string };
export type QuoteRequest = { chainIndex?: unknown; amount?: unknown; fromTokenAddress?: unknown; toTokenAddress?: unknown; slippagePercent?: unknown };
export type SwapRequest = QuoteRequest & { userWalletAddress?: unknown };
export type NormalizedQuoteRequest = { chainIndex: string; amount: string; fromTokenAddress: string; toTokenAddress: string; slippagePercent?: string };
export type NormalizedSwapRequest = NormalizedQuoteRequest & { userWalletAddress: string };

export function buildOkxHeaders(credentials: OkxCredentials, method: string, requestPath: string, body = '', timestamp = new Date().toISOString()): Record<string, string> {
  const signature = createHmac('sha256', credentials.secretKey)
    .update(`${timestamp}${method.toUpperCase()}${requestPath}${body}`)
    .digest('base64');
  return {
    'Content-Type': 'application/json',
    'OK-ACCESS-KEY': credentials.apiKey,
    'OK-ACCESS-SIGN': signature,
    'OK-ACCESS-TIMESTAMP': timestamp,
    'OK-ACCESS-PASSPHRASE': credentials.passphrase,
    ...(credentials.projectId ? { 'OK-ACCESS-PROJECT': credentials.projectId } : {}),
  };
}

export function validateQuoteRequest(candidate: unknown): { ok: true; value: NormalizedQuoteRequest } | { ok: false; error: string } {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return { ok: false, error: 'Request body must be a JSON object.' };
  const input = candidate as QuoteRequest;
  const chainIndex = typeof input.chainIndex === 'string' ? input.chainIndex.trim() : '';
  const amount = typeof input.amount === 'string' ? input.amount.trim() : '';
  const from = typeof input.fromTokenAddress === 'string' ? input.fromTokenAddress.trim() : '';
  const to = typeof input.toTokenAddress === 'string' ? input.toTokenAddress.trim() : '';
  if (!/^\d{1,10}$/.test(chainIndex) || chainIndex === '0') return { ok: false, error: 'chainIndex must be a bounded positive integer string.' };
  if (!/^\d{1,78}$/.test(amount) || BigInt(amount) <= BigInt(0)) return { ok: false, error: 'amount must be a positive base-unit integer string of at most 78 digits.' };
  const validToken = (value: string) => value.length > 0 && value.length <= 128 && !/[\s\u0000-\u001f]/.test(value);
  if (!validToken(from) || !validToken(to) || from.toLowerCase() === to.toLowerCase()) return { ok: false, error: 'Token addresses must be bounded, valid-looking, and different.' };
  if (input.slippagePercent !== undefined) {
    if (typeof input.slippagePercent !== 'string' && typeof input.slippagePercent !== 'number') return { ok: false, error: 'slippagePercent must be a number or numeric string.' };
    if (typeof input.slippagePercent === 'string' && !/^\d+(\.\d+)?$/.test(input.slippagePercent.trim())) return { ok: false, error: 'slippagePercent must be numeric.' };
    const slippage = Number(input.slippagePercent);
    if (!Number.isFinite(slippage) || slippage <= 0 || slippage > 5) return { ok: false, error: 'slippagePercent must be between 0 and 5.' };
  }
  return {
    ok: true,
    value: {
      chainIndex,
      amount,
      fromTokenAddress: from,
      toTokenAddress: to,
      ...(input.slippagePercent === undefined ? {} : { slippagePercent: String(input.slippagePercent).trim() }),
    },
  };
}

export function validateSwapRequest(candidate: unknown): { ok: true; value: NormalizedSwapRequest } | { ok: false; error: string } {
  const base = validateQuoteRequest(candidate);
  if (!base.ok) return base;
  const input = (candidate ?? {}) as SwapRequest;
  const wallet = typeof input.userWalletAddress === 'string' ? input.userWalletAddress.trim() : '';
  // EVM hex (0x + 40) or base58-ish Solana/UTXO-style (32-44 chars); bounded, no whitespace.
  const evm = /^0x[0-9a-fA-F]{40}$/.test(wallet);
  const other = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet);
  if (!evm && !other) return { ok: false, error: 'userWalletAddress must be a valid EVM (0x…40) or base58 wallet address.' };
  return { ok: true, value: { ...base.value, userWalletAddress: wallet } };
}

export async function readJsonBodyLimited(stream: ReadableStream<Uint8Array> | null, maxBytes: number): Promise<unknown> {
  if (!stream) throw new Error('Request body is required.');
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error('Request body is too large.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function isAuthorizedProxyRequest(authorization: string | null, expectedToken: string | undefined): boolean {
  if (!authorization?.startsWith('Bearer ') || !expectedToken) return false;
  const supplied = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(expectedToken);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function credentialsFromEnv(env: NodeJS.ProcessEnv): OkxCredentials | null {
  const apiKey = env.OKX_DEX_API_KEY?.trim();
  const secretKey = env.OKX_DEX_SECRET_KEY?.trim();
  const passphrase = env.OKX_DEX_PASSPHRASE?.trim();
  if (!apiKey || !secretKey || !passphrase) return null;
  return { apiKey, secretKey, passphrase, projectId: env.OKX_DEX_PROJECT_ID?.trim() || undefined };
}
