import { describe, expect, it, vi } from 'vitest';
import { connectOkxEvmWallet, findOkxEvmProvider, shortAddress } from './okx-wallet';

describe('OKX Wallet adapter', () => {
  it('finds only an EIP-1193 compatible OKX provider', () => {
    const request = vi.fn();
    const provider = findOkxEvmProvider({ okxwallet: { request } });
    expect(provider).not.toBeNull();
    expect(provider?.request).toBeTypeOf('function');
    expect(findOkxEvmProvider({ ethereum: { request } })).toBeNull();
    expect(findOkxEvmProvider({ okxwallet: {} })).toBeNull();
  });

  it('connects through eth_requestAccounts and returns chain identity', async () => {
    const request = vi.fn(async ({ method }: { method: string }) => method === 'eth_requestAccounts' ? ['0x1234567890abcdef1234567890abcdef12345678'] : '0x1');
    await expect(connectOkxEvmWallet({ request })).resolves.toEqual({ address: '0x1234567890abcdef1234567890abcdef12345678', chainId: '0x1', family: 'evm' });
  });

  it('rejects empty or malformed identities and shortens addresses safely', async () => {
    await expect(connectOkxEvmWallet({ request: vi.fn(async () => []) })).rejects.toThrow('No OKX Wallet account was authorized.');
    await expect(connectOkxEvmWallet({ request: vi.fn(async ({ method }) => method === 'eth_requestAccounts' ? ['not-an-address'] : '0x1') })).rejects.toThrow('valid EVM address');
    await expect(connectOkxEvmWallet({ request: vi.fn(async ({ method }) => method === 'eth_requestAccounts' ? ['0x1234567890abcdef1234567890abcdef12345678'] : '1') })).rejects.toThrow('valid hexadecimal chain ID');
    expect(shortAddress('0x1234567890abcdef')).toBe('0x1234…cdef');
  });
});
