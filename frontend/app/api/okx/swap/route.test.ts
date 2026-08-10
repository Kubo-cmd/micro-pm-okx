import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';

const endpoint = 'http://localhost/api/okx/swap';
const token = 'synthetic-proxy-token';
const validBody = {
  chainIndex: '1',
  amount: '1000',
  fromTokenAddress: '0x1',
  toTokenAddress: '0x2',
  userWalletAddress: `0x${'ab'.repeat(20)}`,
};

function request(body: string, authorized = true): NextRequest {
  return new NextRequest(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(authorized ? { authorization: `Bearer ${token}` } : {}),
    },
    body,
  });
}

async function json(response: Response): Promise<Record<string, unknown>> {
  return response.json() as Promise<Record<string, unknown>>;
}

describe('unsigned swap construction route', () => {
  beforeEach(() => {
    process.env.OKX_DEX_PROXY_TOKEN = token;
    process.env.OKX_DEX_API_KEY = 'synthetic-api-key';
    process.env.OKX_DEX_SECRET_KEY = 'synthetic-secret';
    process.env.OKX_DEX_PASSPHRASE = 'synthetic-passphrase';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.OKX_DEX_PROXY_TOKEN;
    delete process.env.OKX_DEX_API_KEY;
    delete process.env.OKX_DEX_SECRET_KEY;
    delete process.env.OKX_DEX_PASSPHRASE;
  });

  it('rejects unauthorized requests before any upstream call', async () => {
    const upstream = vi.fn();
    vi.stubGlobal('fetch', upstream);

    const response = await POST(request(JSON.stringify(validBody), false));

    expect(response.status).toBe(401);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('fails closed when server configuration is absent', async () => {
    delete process.env.OKX_DEX_API_KEY;
    const upstream = vi.fn();
    vi.stubGlobal('fetch', upstream);

    const response = await POST(request(JSON.stringify(validBody)));

    expect(response.status).toBe(503);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('rejects malformed and oversized bodies before any upstream call', async () => {
    const upstream = vi.fn();
    vi.stubGlobal('fetch', upstream);

    const malformed = await POST(request('{'));
    const oversized = await POST(request('x'.repeat(4097)));

    expect(malformed.status).toBe(400);
    expect(oversized.status).toBe(413);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('maps an upstream failure to a fail-closed response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('synthetic timeout')));

    const response = await POST(request(JSON.stringify(validBody)));

    expect(response.status).toBe(502);
    expect(await json(response)).toMatchObject({ error: 'OKX DEX swap construction request failed.' });
  });

  it('refuses a high-risk route', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      code: '0',
      data: [{ toTokenAmount: '100', priceImpactPercent: '8.5' }],
    }), { status: 200, headers: { 'content-type': 'application/json' } })));

    const response = await POST(request(JSON.stringify(validBody)));
    const payload = await json(response);

    expect(response.status).toBe(422);
    expect(payload).toMatchObject({ error: 'Route rejected by risk policy.', risk: { grade: 'high' } });
  });

  it('returns only an unsigned, wallet-approval-required low-risk payload', async () => {
    const upstream = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      code: '0',
      data: [{
        toTokenAmount: '995000',
        priceImpactPercent: '0.12',
        quoteRouteList: [{ subRouterList: [{ dex: 'synthetic-dex' }] }],
        tx: { data: '0x00' },
      }],
    }), { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', upstream);

    const response = await POST(request(JSON.stringify(validBody)));
    const payload = await json(response);

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      unsigned: true,
      requiresWalletApproval: true,
      risk: { grade: 'low' },
      code: '0',
    });
    expect(upstream).toHaveBeenCalledTimes(1);
  });
});
