'use client';

import Link from 'next/link';
import { AddressCell, Badge, Card, HashValue } from '@/components/shell-client';
import { SearchBox } from '@/components/search-box';
import { dictionary, fill } from '@/i18n';
import { formatCount, revealedTextFor, truncate } from '@/lib/format';
import type { QuizExplorerBlock } from '@nexus/indexer';
import { useState, useMemo } from 'react';

type SearchType = 'all' | 'block' | 'address' | 'transaction' | 'question';

interface CommitmentHit {
  height: number;
  commitmentHash: string;
  miner: string;
}

interface DirectHit {
  kind: 'block' | 'address' | 'transaction';
  height?: number;
  address?: string;
  hash?: string;
}

interface SearchPageContentProps {
  lang: 'en' | 'th';
  query: string;
  commitment: CommitmentHit | null;
  direct: DirectHit | null;
  nlLink: string | null;
  hits: readonly QuizExplorerBlock[];
}

export function SearchPageContent({
  lang,
  query,
  commitment,
  direct,
  nlLink,
  hits,
}: SearchPageContentProps) {
  const t = dictionary(lang);
  const [searchType, setSearchType] = useState<SearchType>('all');
  const [showFilters, setShowFilters] = useState(false);

  const filteredHits = useMemo(() => {
    if (searchType === 'all') return hits;
    if (searchType === 'question') return hits;
    return hits;
  }, [hits, searchType]);

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-stone-900 dark:text-stone-100">{t.search}</h1>
      <div className="mb-2 max-w-2xl">
        <SearchBox placeholder={t.searchHint} lang={lang} />
      </div>
      <p className="mb-6 text-xs text-stone-500 dark:text-stone-400">{t.searchHint}</p>

      {query ? (
        <p className="mb-4 text-sm text-stone-600 dark:text-stone-400">
          {t.resultsFor}: <b className="break-all text-stone-900 dark:text-stone-100">{truncate(query, 80)}</b>
        </p>
      ) : null}

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3 px-4 py-3 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
        <span className="text-xs font-medium text-stone-700 dark:text-stone-300">{t.search}</span>
        <div className="flex gap-1">
          <button
            onClick={() => setSearchType('all')}
            className={`px-3 py-1.5 text-xs rounded border transition-colors ${
              searchType === 'all'
                ? 'bg-gold text-gold-ink border-gold'
                : 'border-stone-200 dark:border-stone-600 text-stone-700 dark:text-stone-300 hover:border-gold'
            }`}
          >
            {t.filterStatusAll}
          </button>
          <button
            onClick={() => setSearchType('block')}
            className={`px-3 py-1.5 text-xs rounded border transition-colors ${
              searchType === 'block'
                ? 'bg-gold text-gold-ink border-gold'
                : 'border-stone-200 dark:border-stone-600 text-stone-700 dark:text-stone-300 hover:border-gold'
            }`}
          >
            {t.searchTypeBlock}
          </button>
          <button
            onClick={() => setSearchType('address')}
            className={`px-3 py-1.5 text-xs rounded border transition-colors ${
              searchType === 'address'
                ? 'bg-gold text-gold-ink border-gold'
                : 'border-stone-200 dark:border-stone-600 text-stone-700 dark:text-stone-300 hover:border-gold'
            }`}
          >
            {t.searchTypeAddress}
          </button>
          <button
            onClick={() => setSearchType('transaction')}
            className={`px-3 py-1.5 text-xs rounded border transition-colors ${
              searchType === 'transaction'
                ? 'bg-gold text-gold-ink border-gold'
                : 'border-stone-200 dark:border-stone-600 text-stone-700 dark:text-stone-300 hover:border-gold'
            }`}
          >
            {t.searchTypeTx}
          </button>
          <button
            onClick={() => setSearchType('question')}
            className={`px-3 py-1.5 text-xs rounded border transition-colors ${
              searchType === 'question'
                ? 'bg-gold text-gold-ink border-gold'
                : 'border-stone-200 dark:border-stone-600 text-stone-700 dark:text-stone-300 hover:border-gold'
            }`}
          >
            {t.searchTypeQuestion}
          </button>
        </div>
        {query && (
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="ml-auto text-xs text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover"
          >
            {showFilters ? t.filterHide : t.filterShowAll}
          </button>
        )}
      </div>

      {commitment ? (
        <Card title={t.resultsTitle}>
          <p className="text-sm text-stone-700 dark:text-stone-300">{fill(t.answerFoundInBlock, { height: formatCount(commitment.height) })}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            <HashValue value={commitment.commitmentHash} href={`/${lang}/block/${commitment.height}`} />
            <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${commitment.height}`}>
              {t.block} #{formatCount(commitment.height)} →
            </Link>
            <AddressCell address={commitment.miner} lang={lang} />
          </div>
        </Card>
      ) : null}

      {direct?.kind === 'block' ? (
        <Card title={t.resultsTitle}>
          <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${direct.height}`}>
            {t.block} #{direct.height} →
          </Link>
        </Card>
      ) : null}

      {nlLink !== null ? (
        <Card title={t.resultsTitle}>
          <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={nlLink}>
            {truncate(query, 80)} →
          </Link>
        </Card>
      ) : null}

      {direct?.kind === 'address' ? (
        <Card title={t.resultsTitle}>
          <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/address/${(direct.address ?? '').toLowerCase()}`}>
            {t.addressOverview}: <span className="break-all font-mono text-xs">{direct.address}</span> →
          </Link>
        </Card>
      ) : null}

      {direct?.kind === 'transaction' ? (
        <Card title={t.resultsTitle}>
          <p className="text-sm text-stone-700 dark:text-stone-300">
            {t.transactionHash}: <code className="break-all font-mono text-xs">{direct.hash}</code>
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{t.notFound}</p>
        </Card>
      ) : null}

      {filteredHits.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredHits.map((block) => (
            <Card key={block.height} bodyClassName="hover:border-gold hover:shadow-md transition-all">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${block.height}`}>
                  {t.block} #{formatCount(block.height)} →
                </Link>
                <Badge tone="soft">{lang === 'th' ? block.disciplineTh : block.disciplineEn}</Badge>
              </div>
              <p className="text-sm text-stone-800 dark:text-stone-200">{truncate(lang === 'th' ? block.promptTh : block.promptEn, 180)}</p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                {t.publicAnswer}:{' '}
                {block.revealedAnswerIndex === null
                  ? t.notRevealed
                  : truncate(revealedTextFor(block, lang) ?? t.answerUnknown, 80)}
              </p>
            </Card>
          ))}
        </div>
      ) : null}

      {query && !commitment && !direct && nlLink === null && filteredHits.length === 0 ? (
        <Card>
          <p className="text-sm text-stone-600 dark:text-stone-400 text-center py-4">{t.noResults}</p>
        </Card>
      ) : null}
    </>
  );
}