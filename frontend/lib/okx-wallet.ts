export type Eip1193Provider = {
  request(args: { method: string; params?: unknown[] | object }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
};
export type WalletIdentity = { address: string; chainId: string; family: 'evm' };

type BrowserLike = { okxwallet?: unknown; [key: string]: unknown };

export function findOkxEvmProvider(source: BrowserLike): Eip1193Provider | null {
  const candidate = source.okxwallet;
  if (!candidate || typeof candidate !== 'object') return null;
  const request = (candidate as { request?: unknown }).request;
  if (typeof request !== 'function') return null;
  const typed = candidate as { request: Eip1193Provider['request']; on?: Eip1193Provider['on']; removeListener?: Eip1193Provider['removeListener'] };
  return {
    request: typed.request.bind(candidate),
    ...(typeof typed.on === 'function' ? { on: typed.on.bind(candidate) } : {}),
    ...(typeof typed.removeListener === 'function' ? { removeListener: typed.removeListener.bind(candidate) } : {}),
  };
}

export async function connectOkxEvmWallet(provider: Eip1193Provider): Promise<WalletIdentity> {
  const accounts = await provider.request({ method: 'eth_requestAccounts' });
  if (!Array.isArray(accounts) || typeof accounts[0] !== 'string' || !accounts[0]) {
    throw new Error('No OKX Wallet account was authorized.');
  }
  if (!/^0x[a-fA-F0-9]{40}$/.test(accounts[0])) throw new Error('OKX Wallet did not return a valid EVM address.');
  const chainId = await provider.request({ method: 'eth_chainId' });
  if (typeof chainId !== 'string' || !/^0x[0-9a-fA-F]+$/.test(chainId)) throw new Error('OKX Wallet did not return a valid hexadecimal chain ID.');
  return { address: accounts[0], chainId, family: 'evm' };
}

export function shortAddress(address: string): string {
  return address.length <= 12 ? address : `${address.slice(0, 6)}…${address.slice(-4)}`;
}
