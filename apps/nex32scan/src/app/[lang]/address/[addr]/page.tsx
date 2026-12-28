import type { Metadata } from 'next';
import { Shell, langFrom } from '@/components/shell';
import { AddressPageContent } from '@/components/address-page-content';

import { recentAnswers } from '@/lib/chain-data';
import { indexer } from '@/lib/explorer';
import { optionsFor } from '@/lib/format';
import { pageAlternates } from '@/lib/seo';
import { notFound } from 'next/navigation';
import type { HexAddress } from '@nexus/indexer';

/** Reads the address from the path, so it stays a single serverless function. */
export function generateMetadata({ params }: { params: { lang: string; addr: string } }): Metadata {
  return { alternates: pageAlternates(langFrom(params.lang), `/address/${params.addr}`) };
}

export default async function Page({ params }: { params: { lang: string; addr: string } }) {
  const lang = langFrom(params.lang);
  if (!/^0x[0-9a-fA-F]{40}$/.test(params.addr)) notFound();
  const address = params.addr.toLowerCase();
  const explorer = await indexer();
  const [history, feed, snapshot] = await Promise.all([
    explorer.getAddressHistory(address as HexAddress),
    recentAnswers(200),
    explorer.snapshot(),
  ]);
  const answers = feed.filter((row) => row.miner.toLowerCase() === address);
  const optionsByHeight = new Map((snapshot.quizBlocks ?? []).map((block) => [block.height, optionsFor(block, lang)]));

  return (
    <Shell lang={lang}>
      <AddressPageContent
        lang={lang}
        address={address}
        history={history}
        answers={answers}
        optionsByHeight={optionsByHeight}
      />
    </Shell>
  );
}