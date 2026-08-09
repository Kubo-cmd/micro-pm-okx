import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildOkxHeaders, isAuthorizedProxyRequest, readJsonBodyLimited, validateQuoteRequest, validateSwapRequest } from './okx-api';

describe('OKX API adapter', () => {
  it('signs the exact timestamp, method, path, and body', () => {
    const timestamp = '2026-07-14T12:00:00.000Z';
    const path = '/api/v6/dex/aggregator/quote?amount=1&chainIndex=1';
    const expected = createHmac('sha256', 'secret').update(`${timestamp}GET${path}`).digest('base64');

    expect(buildOkxHeaders({ apiKey: 'key', secretKey: 'secret', passphrase: 'pass', projectId: 'project' }, 'GET', path, '', timestamp)).toMatchObject({
      'OK-ACCESS-KEY': 'key',
      'OK-ACCESS-PASSPHRASE': 'pass',
      'OK-ACCESS-PROJECT': 'project',
      'OK-ACCESS-TIMESTAMP': timestamp,
      'OK-ACCESS-SIGN': expected,
    });
  });

  it('rejects malformed quote requests before calling OKX', () => {
    expect(validateQuoteRequest({ chainIndex: '1', amount: '0', fromTokenAddress: '', toTokenAddress: '0x2' }).ok).toBe(false);
    expect(validateQuoteRequest(null).ok).toBe(false);
    expect(validateQuoteRequest([]).ok).toBe(false);
    expect(validateQuoteRequest({ chainIndex: '1', amount: '9'.repeat(100), fromTokenAddress: '0x1', toTokenAddress: '0x2' }).ok).toBe(false);
    expect(validateQuoteRequest({ chainIndex: '1', amount: '1000', fromTokenAddress: '0xAbC', toTokenAddress: '0xabc' }).ok).toBe(false);
    expect(validateQuoteRequest({ chainIndex: '1', amount: '1000', fromTokenAddress: '0x1', toTokenAddress: '0x2', slippagePercent: true }).ok).toBe(false);
    expect(validateQuoteRequest({ chainIndex: ' 1 ', amount: ' 1000 ', fromTokenAddress: ' 0x1 ', toTokenAddress: ' 0x2 ' })).toEqual({
      ok: true,
      value: { chainIndex: '1', amount: '1000', fromTokenAddress: '0x1', toTokenAddress: '0x2' },
    });
  });

  it('reads JSON through a hard byte limit even without content-length', async () => {
    const stream = (text: string) => new ReadableStream<Uint8Array>({ start(controller) { controller.enqueue(new TextEncoder().encode(text)); controller.close(); } });
    await expect(readJsonBodyLimited(stream('{"ok":true}'), 64)).resolves.toEqual({ ok: true });
    await expect(readJsonBodyLimited(stream('x'.repeat(65)), 64)).rejects.toThrow('too large');
    await expect(readJsonBodyLimited(null, 64)).rejects.toThrow('required');
  });

  it('requires a constant-time matching bearer token for quote proxy access', () => {
    expect(isAuthorizedProxyRequest('Bearer dashboard-secret', 'dashboard-secret')).toBe(true);
    expect(isAuthorizedProxyRequest('Bearer wrong', 'dashboard-secret')).toBe(false);
    expect(isAuthorizedProxyRequest(null, 'dashboard-secret')).toBe(false);
    expect(isAuthorizedProxyRequest('Bearer dashboard-secret', undefined)).toBe(false);
  });

  it('validates swap requests: quote rules plus a real wallet address', () => {
    const base = { chainIndex: '1', amount: '1000', fromTokenAddress: '0x1', toTokenAddress: '0x2' };
    // missing / malformed wallets rejected
    expect(validateSwapRequest(base).ok).toBe(false);
    expect(validateSwapRequest({ ...base, userWalletAddress: '' }).ok).toBe(false);
    expect(validateSwapRequest({ ...base, userWalletAddress: '0x123' }).ok).toBe(false);
    expect(validateSwapRequest({ ...base, userWalletAddress: 'not a wallet!!' }).ok).toBe(false);
    expect(validateSwapRequest({ ...base, userWalletAddress: '0x' + 'g'.repeat(40) }).ok).toBe(false);
    // EVM wallet accepted
    expect(validateSwapRequest({ ...base, userWalletAddress: '0x' + 'aB'.repeat(20) })).toEqual({
      ok: true,
      value: { ...base, userWalletAddress: '0x' + 'aB'.repeat(20) },
    });
    // base58 (Solana-style) wallet accepted
    const sol = '4Nd1m' + 'A'.repeat(38);
    expect(validateSwapRequest({ ...base, userWalletAddress: sol }).ok).toBe(true);
    // bad quote fields still rejected even with a good wallet
    expect(validateSwapRequest({ chainIndex: '0', amount: '0', fromTokenAddress: '0x1', toTokenAddress: '0x1', userWalletAddress: '0x' + 'aB'.repeat(20) }).ok).toBe(false);
  });
});
