import type { Metadata } from 'next';
import Image from 'next/image';
import { Card, Shell, Table, langFrom } from '@/components/shell';
import { EraChart } from '@/components/era-chart';
import { PerBlockRewardChart } from '@/components/reward-chart';
import { AllocationPieChart } from '@/components/allocation-chart';
import { dictionary, fill } from '@/i18n';
import { formatCount, formatNex } from '@/lib/format';
import { GENESIS_FACTS, genesisEraRows } from '@/lib/reward';
import { pageAlternates } from '@/lib/seo';
import {
  MAINNET_DEPLOYMENTS,
  addressUrl,
  isAmoyTestMode,
  isDeployed,
  txUrl,
} from '@/lib/chain-contracts';

// Static for both locales (pure constants, no request data).
export function generateStaticParams() { return [{ lang: 'en' }, { lang: 'th' }]; }
export const dynamicParams = false;

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  return { alternates: pageAlternates(langFrom(params.lang), '/token') };
}

const ALLOCATION = [
  { key: 'allocMining', share: 50, color: '#F59E0B' },
  { key: 'allocSale', share: 30, color: '#D97706' },
  { key: 'allocTeam', share: 20, color: '#B45309' },
] as const;

const TOTAL_SUPPLY = 21_000_000;

export default async function Page({ params }: { params: { lang: string } }) {
  const lang = langFrom(params.lang);
  const t = dictionary(lang);
  const eras = genesisEraRows();

  const allocationSegments = ALLOCATION.map((row) => ({
    key: row.key,
    label: t[row.key],
    value: row.share,
    color: row.color,
  }));

  return (
    <Shell lang={lang}>
      <div className="mb-4 flex items-center gap-3">
        <Image src="/logo.png" alt={t.brand} width={44} height={44} className="rounded-xl ring-1 ring-amber-300" />
        <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">{t.tokenomics}</h1>
      </div>

      {/* Genesis Cap Notice */}
      <div className="mb-6 rounded-lg border border-gold/30 bg-gold/5 dark:bg-gold/10 p-4 text-center">
        <p className="font-semibold text-stone-900 dark:text-stone-100">{t.tokenGenesisCap}</p>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{isAmoyTestMode() ? t.amoyTokenNote : t.tokenNote}</p>
      </div>

      {/* Deployed mainnet contracts (registry mirrors deployments/mainnet.json).
          Amoy mode renders nothing here: its registry is still empty, so no
          testnet address is ever presented as a deployed mainnet contract. */}
      {!isAmoyTestMode() && isDeployed() ? (
        <div className="mb-6">
          <Card title={t.deployedContracts}>
            <ul className="space-y-3 text-sm">
              {MAINNET_DEPLOYMENTS.map((deployment) => (
                <li key={deployment.name} className="min-w-0">
                  <span className="font-medium text-stone-900 dark:text-stone-100">{deployment.name}</span>{' '}
                  <a
                    href={addressUrl(deployment.address)}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all font-mono text-xs text-amber-700 underline-offset-2 hover:underline dark:text-amber-300"
                  >
                    {deployment.address}
                  </a>
                  <span className="mt-0.5 block text-xs text-stone-500 dark:text-stone-400">
                    {t.deployTxLabel}:{' '}
                    <a
                      href={txUrl(deployment.deployTx)}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all font-mono underline-offset-2 hover:underline"
                    >
                      {deployment.deployTx}
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card title={t.totalSupply}>
          <p className="text-3xl font-bold text-stone-900 dark:text-stone-100">{formatCount(TOTAL_SUPPLY)} NEX</p>
          <div className="mt-4 flex justify-center">
            <AllocationPieChart
              segments={allocationSegments}
              label={t.tokenAllocation}
            />
          </div>
          <ul className="mt-6 space-y-3 text-sm">
            {ALLOCATION.map((row) => (
              <li key={row.key} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded" style={{ backgroundColor: row.color }} />
                  <span className="text-stone-700 dark:text-stone-300">{t[row.key]}</span>
                </span>
                <span className="font-medium text-stone-900 dark:text-stone-100">
                  {row.share}% · {formatCount((TOTAL_SUPPLY * row.share) / 100)} NEX
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t.genesisEra}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-stone-600 dark:text-stone-400">{t.blockRange}</dt>
            <dd className="text-right text-stone-900 dark:text-stone-100">
              {fill(t.genesisRange, {
                from: formatCount(GENESIS_FACTS.startBlock),
                to: formatCount(GENESIS_FACTS.endBlock),
              })}
            </dd>
            <dt className="text-stone-600 dark:text-stone-400">{t.initialReward}</dt>
            <dd className="text-right text-stone-900 dark:text-stone-100">{formatCount(GENESIS_FACTS.initialRewardNex)} NEX</dd>
            <dt className="text-stone-600 dark:text-stone-400">{t.halvingInterval}</dt>
            <dd className="text-right text-stone-900 dark:text-stone-100">
              {formatCount(GENESIS_FACTS.halvingInterval)} {t.block}
            </dd>
            <dt className="text-stone-600 dark:text-stone-400">{t.genesisEra}</dt>
            <dd className="text-right text-stone-900 dark:text-stone-100">{formatCount(GENESIS_FACTS.allocationNex)} NEX</dd>
          </dl>
          <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">{isAmoyTestMode() ? t.amoyTokenNote : t.tokenNote}</p>
        </Card>
      </div>

      {/* Per-Block Reward Chart */}
      <Card title={t.tokenPerBlockReward} bodyClassName="py-4">
        <div className="border-b border-stone-200 dark:border-stone-700 px-4 pb-3">
          <PerBlockRewardChart eras={eras} label={t.tokenPerBlockReward} />
        </div>
      </Card>

      {/* Halving Schedule Chart */}
      <Card title={t.tokenHalvingSchedule} bodyClassName="py-4">
        <div className="border-b border-stone-200 dark:border-stone-700 px-4 pb-3">
          <EraChart eras={eras} label={t.tokenHalvingSchedule} />
        </div>
        <Table
          head={[t.eraColumn, t.blocksColumn, t.perBlockColumn, t.eraTotalColumn]}
          rows={eras.map((era) => [
            <span key="era" className="text-stone-900 dark:text-stone-100">
              #{era.era}
            </span>,
            <span key="blocks" className="font-mono text-xs text-stone-700 dark:text-stone-300">
              {formatCount(era.fromBlock)}–{formatCount(era.toBlock)}
            </span>,
            <span key="per-block" className="text-stone-900 dark:text-stone-100">
              {formatNex(era.rewardWei)} NEX
            </span>,
            <span key="total" className="text-stone-700 dark:text-stone-300">
              {formatNex(era.eraTotalWei)} NEX
            </span>,
          ])}
        />
      </Card>
    </Shell>
  );
}