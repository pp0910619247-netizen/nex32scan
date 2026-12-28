import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MAINNET_CHAIN_ID,
  MAINNET_DEPLOYMENTS,
  POLYGONSCAN_URL,
  addressUrl,
  isDeployed,
  txUrl,
  type MainnetDeployment,
} from './chain-contracts';

const ADDRESS = '0x0892d2157e00924f9cc9ae8b94cc50018d4dc7f7';
const TX_HASH = `0x${'a'.repeat(64)}`;

describe('mainnet deployment registry', () => {
  it('pins the network to Polygon PoS mainnet (chain 137)', () => {
    expect(MAINNET_CHAIN_ID).toBe(137);

    const explorer = new URL(POLYGONSCAN_URL);
    // Host, not substring: `amoy.polygonscan.com` is the retired testnet.
    expect(explorer.host).toBe('polygonscan.com');
    expect(explorer.protocol).toBe('https:');
    expect(explorer.pathname).toBe('/');
  });

  it('records the six deployed mainnet contracts exactly as in mainnet.json', () => {
    // Authoritative record written by the owner-approved 2026-12-27 deploy.
    const recordUrl = new URL(
      '../../../../packages/contracts/deployments/mainnet.json',
      import.meta.url,
    );
    const record = JSON.parse(readFileSync(recordUrl, 'utf8')) as {
      chainId: number;
      contracts: Array<{ name: string; address: string; deployTx: string }>;
    };

    expect(record.chainId).toBe(137);
    expect(record.contracts).toHaveLength(6);
    expect(MAINNET_DEPLOYMENTS).toHaveLength(6);
    // Exact match, address casing included: the registry must never drift
    // from the deployment record, and never hold a testnet/placeholder entry.
    expect(MAINNET_DEPLOYMENTS).toEqual(
      record.contracts.map(({ name, address, deployTx }) => ({ name, address, deployTx })),
    );
    expect(isDeployed()).toBe(true);
    expect(isDeployed([])).toBe(false);
  });

  it('only reports deployed once real entries are recorded', () => {
    const deployment: MainnetDeployment = {
      name: 'NexToken',
      address: ADDRESS,
      deployTx: TX_HASH,
    };

    expect(isDeployed([deployment])).toBe(true);
  });

  it('builds PolygonScan mainnet URLs for addresses and transactions', () => {
    for (const url of [addressUrl(ADDRESS), txUrl(TX_HASH)]) {
      expect(new URL(url).host).toBe('polygonscan.com');
      expect(new URL(url).protocol).toBe('https:');
    }
    expect(addressUrl(ADDRESS)).toBe(`https://polygonscan.com/address/${ADDRESS}`);
    expect(txUrl(TX_HASH)).toBe(`https://polygonscan.com/tx/${TX_HASH}`);
  });
});
