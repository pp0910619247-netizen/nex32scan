/**
 * On-chain contract surface for Nexus Architect — Polygon PoS mainnet (137).
 *
 * Zero-dependency ABI surface: every selector is the first 4 bytes of
 * keccak256(signature), and the codec only handles the narrow set of types
 * the wallet/claim UI actually reads. No viem/ethers dependency — AGENTS.md
 * §10 forbids `pnpm install`, so clients (web `window.ethereum` + JSON-RPC
 * fetch, mobile `@metamask/connect-evm` + fetch) build calls from here.
 *
 * Addresses are `null` until the owner-approved mainnet deployment is recorded
 * (AGENTS.md §9). While any address is null, UI must render the honest
 * "deployment pending" state, never a fake balance or a dead claim button.
 */

/** Polygon PoS mainnet — the only chain this project deploys to. */
export const POLYGON_MAINNET_CHAIN_ID = 137 as const;
export const POLYGON_MAINNET_HEX = '0x89' as const;

/**
 * Public Polygon RPC endpoints, tried in order. A wallet-connected client
 * should prefer the provider's own RPC; these are the read-only fallbacks.
 */
export const POLYGON_RPC_ENDPOINTS: readonly string[] = [
  'https://polygon-bor-rpc.publicnode.com',
  'https://polygon-rpc.com',
  'https://rpc.ankr.com/polygon',
] as const;

/** Env var names read by {@link resolveContractAddresses}. */
export const CONTRACT_ENV_KEYS = {
  token: ['NEXUS_TOKEN_ADDRESS', 'NEXT_PUBLIC_NEXUS_TOKEN_ADDRESS', 'EXPO_PUBLIC_NEXUS_TOKEN_ADDRESS'],
  mining: ['NEXUS_MINING_ADDRESS', 'NEXT_PUBLIC_NEXUS_MINING_ADDRESS', 'EXPO_PUBLIC_NEXUS_MINING_ADDRESS'],
  treasury: ['NEXUS_TREASURY_ADDRESS', 'NEXT_PUBLIC_NEXUS_TREASURY_ADDRESS', 'EXPO_PUBLIC_NEXUS_TREASURY_ADDRESS'],
  teamVesting: ['NEXUS_TEAM_VESTING_ADDRESS', 'NEXT_PUBLIC_NEXUS_TEAM_VESTING_ADDRESS', 'EXPO_PUBLIC_NEXUS_TEAM_VESTING_ADDRESS'],
  milestoneAnchor: ['NEXUS_MILESTONE_ANCHOR_ADDRESS', 'NEXT_PUBLIC_NEXUS_MILESTONE_ANCHOR_ADDRESS', 'EXPO_PUBLIC_NEXUS_MILESTONE_ANCHOR_ADDRESS'],
  quizSet: ['NEXUS_QUIZ_SET_ADDRESS', 'NEXT_PUBLIC_NEXUS_QUIZ_SET_ADDRESS', 'EXPO_PUBLIC_NEXUS_QUIZ_SET_ADDRESS'],
  rpc: ['NEXUS_RPC_URL', 'NEXT_PUBLIC_NEXUS_RPC_URL', 'EXPO_PUBLIC_NEXUS_RPC_URL'],
} as const;

export interface ContractAddresses {
  readonly token: string | null;
  readonly mining: string | null;
  readonly treasury: string | null;
  readonly teamVesting: string | null;
  readonly milestoneAnchor: string | null;
  readonly quizSet: string | null;
  readonly rpc: string | null;
}

function firstDefined(keys: readonly string[], env: Record<string, string | undefined>): string | null {
  for (const key of keys) {
    const value = env[key]?.trim();
    if (value && /^0x[0-9a-fA-F]{40}$/.test(value)) {
      return value.toLowerCase();
    }
  }
  return null;
}

function firstDefinedRaw(keys: readonly string[], env: Record<string, string | undefined>): string | null {
  for (const key of keys) {
    const value = env[key]?.trim();
    if (value) return value;
  }
  return null;
}

/**
 * Resolves deployed addresses from an env record. Pass `process.env` (web) or
 * a pre-read map (mobile). Every field is null until the real mainnet
 * deployment is recorded — null means "pending", never "zero address".
 */
export function resolveContractAddresses(env: Record<string, string | undefined>): ContractAddresses {
  return {
    token: firstDefined(CONTRACT_ENV_KEYS.token, env),
    mining: firstDefined(CONTRACT_ENV_KEYS.mining, env),
    treasury: firstDefined(CONTRACT_ENV_KEYS.treasury, env),
    teamVesting: firstDefined(CONTRACT_ENV_KEYS.teamVesting, env),
    milestoneAnchor: firstDefined(CONTRACT_ENV_KEYS.milestoneAnchor, env),
    quizSet: firstDefined(CONTRACT_ENV_KEYS.quizSet, env),
    rpc: firstDefinedRaw(CONTRACT_ENV_KEYS.rpc, env),
  };
}

/** True only when the token (and therefore the suite) is actually deployed. */
export function isMainnetDeployed(addresses: ContractAddresses): boolean {
  return addresses.token !== null;
}

/** First 4 bytes of keccak256(signature) — verified against @noble/hashes. */
export const SELECTOR = {
  // ERC20 (NexToken)
  balanceOf: '0x70a08231',
  decimals: '0x313ce567',
  symbol: '0x95d89b41',
  name: '0x06fdde03',
  totalSupply: '0x18160ddd',
  // NexusMining
  submitAnswer: '0x7935ec68',
  blockReward: '0x25d1818b',
  totalMiningMinted: '0x3271e471',
  commitProblem: '0x5ebdd5c4',
  // TeamVesting
  releasable: '0xfbccedae',
  release: '0x86d1a69f',
  vestedAmount: '0x1bfce853',
  beneficiary: '0x38af3eed',
  startTime: '0x78e97925',
  released: '0x96132521',
  // AccessControl / Pausable / Ownable
  paused: '0x5c975abb',
  owner: '0x8da5cb5b',
  mint: '0x40c10f19',
} as const;

/** Left-pad a hex string (without 0x) to 64 nibbles (32 bytes). */
function pad32(hex: string): string {
  const clean = hex.replace(/^0x/, '').toLowerCase();
  if (clean.length > 64) throw new RangeError(`ABI value exceeds 32 bytes: ${clean.length} nibbles`);
  return '0'.repeat(64 - clean.length) + clean;
}

/** Encode a 20-byte address as a 32-byte ABI word. */
export function encodeAddress(address: string): string {
  const clean = address.replace(/^0x/, '').toLowerCase();
  if (clean.length !== 40) throw new RangeError(`Invalid address length: ${clean.length}`);
  return pad32(clean);
}

/** Encode a non-negative integer (number / bigint / decimal string) as uint256. */
export function encodeUint256(value: number | bigint | string): string {
  let big: bigint;
  if (typeof value === 'bigint') {
    big = value;
  } else if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value)) {
      throw new RangeError(`uint256 must be a non-negative integer: ${value}`);
    }
    big = BigInt(value);
  } else {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) throw new RangeError(`uint256 invalid decimal string: ${value}`);
    big = BigInt(trimmed);
  }
  if (big < 0n) throw new RangeError('uint256 must be non-negative');
  return pad32(big.toString(16));
}

/** Encode a 32-byte hex word (bytes32) — must be exactly 32 bytes. */
export function encodeBytes32(hex: string): string {
  const clean = hex.replace(/^0x/, '').toLowerCase();
  if (clean.length !== 64) throw new RangeError(`bytes32 must be 64 hex nibbles: ${clean.length}`);
  return clean;
}

/** `balanceOf(address)` calldata. */
export function calldataBalanceOf(address: string): string {
  return SELECTOR.balanceOf + encodeAddress(address);
}

/** `releasable()` calldata (no args). */
export function calldataReleasable(): string {
  return SELECTOR.releasable;
}

/** `release()` calldata (no args) — TeamVesting, only callable by beneficiary. */
export function calldataRelease(): string {
  return SELECTOR.release;
}

/** `submitAnswer(uint256 height, bytes32 minerCommit)` calldata. */
export function calldataSubmitAnswer(height: number | bigint, minerCommit: string): string {
  return SELECTOR.submitAnswer + encodeUint256(height) + encodeBytes32(minerCommit);
}

/** `blockReward(uint256 height)` calldata. */
export function calldataBlockReward(height: number | bigint): string {
  return SELECTOR.blockReward + encodeUint256(height);
}

/** Decode a single uint256 from an `eth_call` 0x… return string. */
export function decodeUint256(hex: string | null | undefined): bigint | null {
  if (!hex || hex === '0x') return null;
  const clean = hex.replace(/^0x/, '');
  if (clean.length < 64) return null;
  try {
    return BigInt('0x' + clean.slice(0, 64));
  } catch {
    return null;
  }
}

/** Decode a single address from an `eth_call` return string (last 20 bytes of word). */
export function decodeAddress(hex: string | null | undefined): string | null {
  if (!hex || hex === '0x') return null;
  const clean = hex.replace(/^0x/, '');
  if (clean.length < 64) return null;
  return '0x' + clean.slice(24, 64).toLowerCase();
}

/** JSON-RPC 2.0 request body builder for eth_call (read-only). */
export function ethCallPayload(to: string, data: string, block = 'latest'): unknown {
  return {
    jsonrpc: '2.0',
    id: 1,
    method: 'eth_call',
    params: [{ to, data }, block],
  };
}

/** JSON-RPC 2.0 request body for eth_getBalance (native POL). */
export function ethGetBalancePayload(address: string, block = 'latest'): unknown {
  return {
    jsonrpc: '2.0',
    id: 1,
    method: 'eth_getBalance',
    params: [address, block],
  };
}

/** POST a JSON-RPC call with a 10s timeout; returns the parsed result string or null. */
export async function rpcPost(endpoint: string, payload: unknown): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { result?: string; error?: unknown };
    return typeof body.result === 'string' ? body.result : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Try each endpoint in order; returns the first non-null result. */
export async function rpcPostAny(endpoints: readonly string[], payload: unknown): Promise<string | null> {
  for (const endpoint of endpoints) {
    const result = await rpcPost(endpoint, payload);
    if (result !== null) return result;
  }
  return null;
}

/** NEX has 18 decimals — format wei to a human string without float rounding. */
export function formatNexFromWei(wei: bigint, maxFractionDigits = 4): string {
  const negative = wei < 0n;
  const abs = negative ? -wei : wei;
  const whole = abs / 1_000_000_000_000_000_000n;
  const frac = abs % 1_000_000_000_000_000_000n;
  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (frac === 0n || maxFractionDigits <= 0) return (negative ? '-' : '') + wholeStr;
  let fracStr = frac.toString().padStart(18, '0').slice(0, maxFractionDigits);
  fracStr = fracStr.replace(/0+$/, '');
  return fracStr.length > 0 ? `${negative ? '-' : ''}${wholeStr}.${fracStr}` : `${negative ? '-' : ''}${wholeStr}`;
}

