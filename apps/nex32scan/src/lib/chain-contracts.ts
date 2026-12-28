/**
 * Contracts this project deploys to Polygon PoS mainnet (chain 137).
 *
 * Public data by construction — an address is visible to anyone watching the
 * chain, so nothing here is a secret. The authoritative record, including
 * deploy tx hashes and the setup calls that followed them, lives in
 * `packages/contracts/deployments/mainnet.json`; keep the two in step whenever
 * a new deployment happens.
 *
 * The owner-approved mainnet broadcast happened on 2026-12-27 and the six
 * records below mirror `mainnet.json` exactly (name/address/deployTx).
 * Never paste a testnet address or a placeholder here: while
 * {@link isDeployed} is false every address surface must show the honest
 * "pending deployment" state instead of a link. Polygonscan source
 * verification is still pending (no API key on this machine); the on-chain
 * addresses themselves are live regardless.
 */

/** Polygon PoS mainnet — the default (production) network, chainId 137. */
export const MAINNET_CHAIN_ID = 137;

/**
 * Polygon Amoy testnet (chainId 80002). Reachable only through the explicit
 * amoy-test mode below — never the default. Amoy deployments live in their
 * own registry and must never be copied into MAINNET_DEPLOYMENTS.
 */
export const AMOY_TEST_CHAIN_ID = 80002;

/**
 * Single explorer network-mode switch: NEXT_PUBLIC_NEXUS_NETWORK_MODE=
 * amoy-test selects the Amoy testnet registry + testnet labeling. Anything
 * else (including unset) is mainnet mode. Read as a literal member access
 * so Next.js inlines it into the browser bundle at build time.
 */
export const EXPLORER_NETWORK_MODE: 'mainnet' | 'amoy-test' =
  process.env.NEXT_PUBLIC_NEXUS_NETWORK_MODE === 'amoy-test' ? 'amoy-test' : 'mainnet';

export function isAmoyTestMode(mode: string = EXPLORER_NETWORK_MODE): boolean {
  return mode === 'amoy-test';
}

/** PolygonScan block explorer base URL (mainnet, chain 137). */
export const POLYGONSCAN_URL = 'https://polygonscan.com';

/** AmoyScan block explorer base URL (Amoy testnet, chain 80002). */
export const AMOYSCAN_URL = 'https://amoy.polygonscan.com';

export interface MainnetDeployment {
  /** Contract name as it appears in the Solidity source. */
  readonly name: string;
  /** Address exactly as recorded in mainnet.json (checksummed case). */
  readonly address: string;
  /** Hash of the contract-creation transaction. */
  readonly deployTx: string;
}

/**
 * Deployed mainnet contracts (owner-approved broadcast, 2026-12-27). Mirrors
 * `packages/contracts/deployments/mainnet.json` entry for entry; a unit test
 * reads that JSON and fails if the two ever drift apart.
 */
export const MAINNET_DEPLOYMENTS: readonly MainnetDeployment[] = [
  {
    name: 'NexToken',
    address: '0x7c2B3aff030c9BFAA35Df44a85e7849AfD27e6Bc',
    deployTx: '0x1abba46b8ac22062f46bad77b44d5e586c34d16984ebba2aba105d2b2c71e5cf',
  },
  {
    name: 'ImpactTreasury',
    address: '0xc9b1c153C5d0eA092358594a475e60b4E031F4cc',
    deployTx: '0xc5e7576bc0201e1ff1876d37c3ac97d90516be3dcb4a08835ab3974e11d6e4a7',
  },
  {
    name: 'NexusMining',
    address: '0xb4758fD9f29B63Ce3371cE961ACfEd48C5d2D7A2',
    deployTx: '0xcd0b7e47882ade82e6215f598e69d064ae889cd751a1a9cc09b6a0233fe6fa0d',
  },
  {
    name: 'TeamVesting',
    address: '0xeAE64047Bb5BBFF41bd6e93b985a60975BD22f62',
    deployTx: '0x9055365a8f8433c4fd32094d9341d4f9085904cc2eb95e14fee0952c5d44cd06',
  },
  {
    name: 'MilestoneAnchor',
    address: '0xFf04387C20F6130DE98E248367E4Ce35C087bd0E',
    deployTx: '0xb217d9605a836a464c8259f0524f36a82a7364abc0cfd9a2ba14ab94e9c01d79',
  },
  {
    name: 'QuizQuestionSet',
    address: '0xDcdb5e02A7F07979FAF966597252396bAD63E260',
    deployTx: '0xd7d53bddb23351ce112ffb9dba6496049636c6d2c9dcc86f1207f02a2b4d31fa',
  },
];

/**
 * True only once at least one real mainnet deployment is recorded.
 * UI must render a "pending deployment" state while this is false.
 */
export function isDeployed(deployments: readonly MainnetDeployment[] = MAINNET_DEPLOYMENTS): boolean {
  return deployments.length > 0;
}

/** A deployed Amoy testnet contract (same public shape as mainnet records). */
export interface AmoyTestDeployment {
  readonly name: string;
  readonly address: string;
  readonly deployTx: string;
}

/**
 * Deployed Amoy test contracts. Empty until an owner-approved Amoy test
 * broadcast has happened and the addresses are verified on chain — never
 * paste a placeholder here. The authoritative record lives in
 * `packages/contracts/deployments/amoy-test.json`.
 */
export const AMOY_TEST_DEPLOYMENTS: readonly AmoyTestDeployment[] = [];

/** PolygonScan (Amoy) URL for an address on the Amoy testnet. */
export function amoyAddressUrl(address: string): string {
  return `${AMOYSCAN_URL}/address/${address}`;
}

/** PolygonScan (Amoy) URL for a transaction on the Amoy testnet. */
export function amoyTxUrl(hash: string): string {
  return `${AMOYSCAN_URL}/tx/${hash}`;
}

/** PolygonScan URL for an address on mainnet. */
export function addressUrl(address: string): string {
  return `${POLYGONSCAN_URL}/address/${address}`;
}

/** PolygonScan URL for a transaction on mainnet. */
export function txUrl(hash: string): string {
  return `${POLYGONSCAN_URL}/tx/${hash}`;
}
