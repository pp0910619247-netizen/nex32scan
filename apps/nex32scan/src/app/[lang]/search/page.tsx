import type { Metadata } from 'next';
import { langFrom } from '@/components/shell';
import { SearchPageContent } from '@/components/search-page-content';
import { findAnswerByCommitment } from '@/lib/chain-data';
import { indexer } from '@/lib/explorer';
import { labFlags } from '@/lib/lab';
import { nlHref, parseNlQuery } from '@/lib/nl-search';
import { pageAlternates } from '@/lib/seo';
import type { QuizExplorerBlock } from '@nexus/indexer';

// Reads ?q= from the request, so it stays a single serverless function.
export const dynamic = 'force-dynamic';

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  return { alternates: pageAlternates(langFrom(params.lang), '/search') };
}

const MAX_HITS = 25;

/** Keyword search over the sealed quiz blocks (prompt / options / discipline). */
function textHits(blocks: readonly QuizExplorerBlock[], query: string): QuizExplorerBlock[] {
  const needle = query.toLowerCase();
  return blocks
    .filter(
      (block) =>
        block.promptTh.toLowerCase().includes(needle) ||
        block.promptEn.toLowerCase().includes(needle) ||
        block.disciplineTh.toLowerCase().includes(needle) ||
        block.disciplineEn.toLowerCase().includes(needle) ||
        block.options.some((option) => option.toLowerCase().includes(needle)) ||
        (block.optionsEn ?? []).some((option) => option.toLowerCase().includes(needle)),
    )
    .slice(-MAX_HITS)
    .reverse();
}

export default async function Page({ params, searchParams }: { params: { lang: string }; searchParams: { q?: string } }) {
  const lang = langFrom(params.lang);
  const query = (searchParams.q ?? '').trim();
  const explorer = await indexer();

  // A 64-hex query is a commitment hash: resolve it to the block that sealed it
  // (the node keeps no hash index, so this scans the newest answers).
  const commitment = /^0x[0-9a-fA-F]{64}$/.test(query) ? await findAnswerByCommitment(query) : undefined;
  const direct = !commitment && query ? await explorer.search(query) : undefined;
  // Innovation Lab: natural-language intents resolve to pages (flag-gated).
  const snapshot = await explorer.snapshot();
  const nlTarget = !commitment && !direct && query && labFlags().nlSearch ? parseNlQuery(query) : null;
  const nlLink =
    nlTarget === null ? null : nlHref(lang, nlTarget, snapshot.stats.latestBlockHeight);
  const hits =
    !commitment && !direct && nlLink === null && query ? textHits(snapshot.quizBlocks ?? [], query) : [];

  return (
    <SearchPageContent
      lang={lang}
      query={query}
      commitment={commitment ?? null}
      direct={direct ?? null}
      nlLink={nlLink}
      hits={hits}
    />
  );
}
