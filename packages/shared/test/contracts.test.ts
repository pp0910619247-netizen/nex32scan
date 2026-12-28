import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  calldataBalanceOf,
  calldataBlockReward,
  calldataReleasable,
  calldataRelease,
  calldataSubmitAnswer,
  decodeAddress,
  decodeUint256,
  encodeAddress,
  encodeBytes32,
  encodeUint256,
  ethCallPayload,
  ethGetBalancePayload,
  formatNexFromWei,
  isMainnetDeployed,
  resolveContractAddresses,
  rpcPost,
  rpcPostAny,
  SELECTOR,
} from '../src/constants/contracts.js';

const ADDR = '0x1234567890abcdef1234567890abcdef12345678';

describe('contracts ABI codec', () => {
  it('encodes an address as a left-padded 32-byte word', () => {
    expect(encodeAddress(ADDR)).toBe('0000000000000000000000001234567890abcdef1234567890abcdef12345678');
  });

  it('encodes uint256 from number, bigint, and decimal string', () => {
    expect(encodeUint256(1)).toBe('0'.repeat(63) + '1');
    expect(encodeUint256(256n)).toBe('0'.repeat(61) + '100');
    expect(encodeUint256('10')).toBe('0'.repeat(63) + 'a');
  });

  it('rejects negative or non-integer uint256', () => {
    expect(() => encodeUint256(-1)).toThrow();
    expect(() => encodeUint256(1.5)).toThrow();
    expect(() => encodeUint256('abc')).toThrow();
  });

  it('encodes bytes32 verbatim (64 nibbles)', () => {
    const word = '0x' + 'ab'.repeat(32);
    expect(encodeBytes32(word)).toBe('ab'.repeat(32));
    expect(() => encodeBytes32('0x1234')).toThrow();
  });

  it('builds balanceOf calldata with the verified selector', () => {
    expect(calldataBalanceOf(ADDR)).toBe(SELECTOR.balanceOf + encodeAddress(ADDR));
    expect(calldataBalanceOf(ADDR).slice(0, 10)).toBe('0x70a08231');
  });

  it('builds no-arg calldata as just the selector', () => {
    expect(calldataReleasable()).toBe(SELECTOR.releasable);
    expect(calldataRelease()).toBe(SELECTOR.release);
  });

  it('builds submitAnswer(uint256,bytes32) calldata', () => {
    const commit = '0x' + 'cd'.repeat(32);
    const data = calldataSubmitAnswer(7, commit);
    expect(data.slice(0, 10)).toBe(SELECTOR.submitAnswer);
    expect(data.length).toBe(10 + 64 + 64);
  });

  it('builds blockReward(uint256) calldata', () => {
    expect(calldataBlockReward(10)).toBe(SELECTOR.blockReward + encodeUint256(10));
  });

  it('decodes a uint256 return word', () => {
    const hex = '0x' + '0'.repeat(62) + '2a'; // 42
    expect(decodeUint256(hex)).toBe(42n);
    expect(decodeUint256(null)).toBeNull();
    expect(decodeUint256('0x')).toBeNull();
  });

  it('decodes an address return word (last 20 bytes)', () => {
    const hex = '0x' + '0'.repeat(24) + '1234567890abcdef1234567890abcdef12345678';
    expect(decodeAddress(hex)).toBe(ADDR);
    expect(decodeAddress(undefined)).toBeNull();
  });

  it('formats NEX wei without float rounding', () => {
    expect(formatNexFromWei(1_000_000_000_000_000_000n)).toBe('1');
    expect(formatNexFromWei(0n)).toBe('0');
    expect(formatNexFromWei(5_500_000_000_000_000_000n)).toBe('5.5');
    expect(formatNexFromWei(1_234_567_000_000_000_000_000_000n)).toContain('1,234,567');
  });
});

describe('contract address resolution', () => {
  it('returns all null when no env vars are set', () => {
    const addresses = resolveContractAddresses({});
    expect(isMainnetDeployed(addresses)).toBe(false);
    expect(addresses.token).toBeNull();
    expect(addresses.mining).toBeNull();
  });

  it('reads a token address from any supported env prefix', () => {
    const addresses = resolveContractAddresses({ NEXT_PUBLIC_NEXUS_TOKEN_ADDRESS: ADDR });
    expect(addresses.token).toBe(ADDR.toLowerCase());
    expect(isMainnetDeployed(addresses)).toBe(true);
  });

  it('ignores malformed addresses', () => {
    const addresses = resolveContractAddresses({ NEXUS_TOKEN_ADDRESS: 'not-an-address' });
    expect(addresses.token).toBeNull();
  });

  it('selectors are the verified 4-byte keccak prefixes', () => {
    expect(SELECTOR.balanceOf).toBe('0x70a08231');
    expect(SELECTOR.releasable).toBe('0xfbccedae');
    expect(SELECTOR.release).toBe('0x86d1a69f');
    expect(SELECTOR.submitAnswer).toBe('0x7935ec68');
  });

  it('reads the RPC override without address validation', () => {
    const addresses = resolveContractAddresses({
      NEXUS_RPC_URL: '  https://example.invalid/rpc  ',
    });
    expect(addresses.rpc).toBe('https://example.invalid/rpc');
    expect(isMainnetDeployed(addresses)).toBe(false);
  });

  it('falls through an invalid address to the next configured key', () => {
    const addresses = resolveContractAddresses({
      NEXUS_TOKEN_ADDRESS: '0xdeadbeef',
      NEXT_PUBLIC_NEXUS_TOKEN_ADDRESS: ADDR,
    });
    expect(addresses.token).toBe(ADDR.toLowerCase());
  });
});

describe('contracts RPC helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds eth_call payloads with the default and an explicit block', () => {
    const call = ethCallPayload(ADDR, '0xabcdef');
    expect(call).toMatchObject({
      jsonrpc: '2.0',
      method: 'eth_call',
      params: [{ to: ADDR, data: '0xabcdef' }, 'latest'],
    });
    const pinned = ethCallPayload(ADDR, '0xabcdef', '0x10');
    expect((pinned as { params: unknown[] }).params[1]).toBe('0x10');
  });

  it('builds eth_getBalance payloads', () => {
    const payload = ethGetBalancePayload(ADDR) as { method: string; params: string[] };
    expect(payload.method).toBe('eth_getBalance');
    expect(payload.params).toEqual([ADDR, 'latest']);
  });

  it('returns the JSON-RPC result string on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ result: '0x2a' }), { status: 200 })),
    );
    await expect(rpcPost('https://rpc.invalid', {})).resolves.toBe('0x2a');
  });

  it('returns null for a non-2xx response, a missing result, and a thrown fetch', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    await expect(rpcPost('https://rpc.invalid', {})).resolves.toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: { code: -1 } }), { status: 200 })),
    );
    await expect(rpcPost('https://rpc.invalid', {})).resolves.toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      }),
    );
    await expect(rpcPost('https://rpc.invalid', {})).resolves.toBeNull();
  });

  it('tries endpoints in order and stops at the first result', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'down' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ result: '0x01' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(rpcPostAny(['https://a.invalid', 'https://b.invalid'], {})).resolves.toBe('0x01');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns null when every endpoint fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('down', { status: 503 })));
    await expect(rpcPostAny(['https://a.invalid', 'https://b.invalid'], {})).resolves.toBeNull();
  });
});

describe('decode and format edge cases', () => {
  it('rejects short or malformed return words', () => {
    expect(decodeUint256('0x1234')).toBeNull();
    expect(decodeUint256('0x' + 'zz'.repeat(32))).toBeNull();
    expect(decodeAddress('0x1234')).toBeNull();
    expect(decodeAddress('0x')).toBeNull();
  });

  it('formats negative and truncated values', () => {
    expect(formatNexFromWei(-1_500_000_000_000_000_000n)).toBe('-1.5');
    expect(formatNexFromWei(1_500_000_000_000_000_000n, 0)).toBe('1');
    expect(formatNexFromWei(1_000_000_000_000_000_001n)).toBe('1');
    expect(formatNexFromWei(0n, 0)).toBe('0');
  });
});
