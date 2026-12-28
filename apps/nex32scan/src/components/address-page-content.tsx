'use client';

import { Badge, Card, HashValue, Nex, ShortAddress, Table } from '@/components/shell-client';
import { RelativeTime } from '@/components/live';
import { dictionary, timeWords } from '@/i18n';
import { formatCount, optionText, truncate } from '@/lib/format';
import { useState, useMemo } from 'react';

type TabType = 'all' | 'correct' | 'incorrect';

interface AddressHistoryItem {
  block: { height: number };
  share: { address: string; amountWei: bigint };
  isWinner: boolean;
}

interface AddressAnswer {
  height: number;
  choice: number;
  correct: boolean;
  answeredAt: number;
  commitmentHash: string;
}

interface AddressPageContentProps {
  lang: 'en' | 'th';
  address: string;
  history: readonly AddressHistoryItem[];
  answers: readonly AddressAnswer[];
  optionsByHeight: Map<number, readonly string[]>;
}

export function AddressPageContent({
  lang,
  address,
  history,
  answers,
  optionsByHeight,
}: AddressPageContentProps) {
  const t = dictionary(lang);
  const words = timeWords(lang);

  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const filteredAnswers = useMemo(() => {
    switch (activeTab) {
      case 'correct':
        return answers.filter((a) => a.correct);
      case 'incorrect':
        return answers.filter((a) => !a.correct);
      default:
        return answers;
    }
  }, [answers, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filteredAnswers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageAnswers = filteredAnswers.slice((safePage - 1) * pageSize, safePage * pageSize);

  const correctCount = answers.filter((a) => a.correct).length;
  const incorrectCount = answers.length - correctCount;

  return (
    <>
      <h1 className="mb-1 text-2xl font-bold text-stone-900 dark:text-stone-100">{t.addressOverview}</h1>
      <p className="mb-4 break-all font-mono text-sm text-stone-700 dark:text-stone-300">{address}</p>

      {/* Overview Stats */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-4">
          <div className="text-[11px] uppercase tracking-wide text-stone-500 dark:text-stone-400">{t.addressTotalAnswers}</div>
          <div className="mt-1 text-2xl font-bold text-stone-900 dark:text-stone-100">{formatCount(answers.length)}</div>
        </div>
        <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-4">
          <div className="text-[11px] uppercase tracking-wide text-stone-500 dark:text-stone-400">{t.addressCorrectAnswers}</div>
          <div className="mt-1 text-2xl font-bold text-gold">{formatCount(correctCount)}</div>
        </div>
        <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-4">
          <div className="text-[11px] uppercase tracking-wide text-stone-500 dark:text-stone-400">{t.addressIncorrectAnswers}</div>
          <div className="mt-1 text-2xl font-bold text-nex-danger">{formatCount(incorrectCount)}</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`${t.answersByMiner} · ${formatCount(answers.length)}`} bodyClassName="">
          {/* Tabs */}
          <div className="mb-4 flex gap-1 border-b border-stone-200 dark:border-stone-700">
            <button
              onClick={() => { setActiveTab('all'); setPage(1); }}
              className={`px-3 py-2 text-sm font-medium rounded-t border-b-2 transition-colors ${
                activeTab === 'all'
                  ? 'border-gold text-gold'
                  : 'border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300'
              }`}
              aria-current={activeTab === 'all' ? 'page' : undefined}
            >
              {t.addressTabAll} ({formatCount(answers.length)})
            </button>
            <button
              onClick={() => { setActiveTab('correct'); setPage(1); }}
              className={`px-3 py-2 text-sm font-medium rounded-t border-b-2 transition-colors ${
                activeTab === 'correct'
                  ? 'border-gold text-gold'
                  : 'border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300'
              }`}
              aria-current={activeTab === 'correct' ? 'page' : undefined}
            >
              {t.addressTabCorrect} ({formatCount(correctCount)})
            </button>
            <button
              onClick={() => { setActiveTab('incorrect'); setPage(1); }}
              className={`px-3 py-2 text-sm font-medium rounded-t border-b-2 transition-colors ${
                activeTab === 'incorrect'
                  ? 'border-gold text-gold'
                  : 'border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300'
              }`}
              aria-current={activeTab === 'incorrect' ? 'page' : undefined}
            >
              {t.addressTabIncorrect} ({formatCount(incorrectCount)})
            </button>
          </div>

          {pageAnswers.length === 0 ? (
            <p className="p-4 text-sm text-stone-600 dark:text-stone-400">{t.noActivity}</p>
          ) : (
            <>
              <Table
                head={[t.block, t.tableChoice, t.tableResult, t.tableAge, t.tableCommitment]}
                rows={pageAnswers.map((answer) => [
                  <a key="block" className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${answer.height}`}>
                    #{formatCount(answer.height)}
                  </a>,
                  <span key="choice" className="text-stone-800 dark:text-stone-200">
                    {truncate(optionText(optionsByHeight.get(answer.height) ?? [], answer.choice) ?? t.answerUnknown, 48)}
                  </span>,
                  <Badge key="result" tone={answer.correct ? 'solid' : 'outline'}>
                    {answer.correct ? t.correct : t.incorrect}
                  </Badge>,
                  <RelativeTime key="age" timestamp={answer.answeredAt} words={words} />,
                  <HashValue key="commit" value={answer.commitmentHash} href={`/${lang}/block/${answer.height}`} />,
                ])}
              />
              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm text-stone-600 dark:text-stone-400">
                    {t.page} {formatCount(safePage)} / {formatCount(totalPages)}
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded border border-stone-200 dark:border-stone-700 px-3 py-1 text-sm disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                    >
                      ← {t.previousBlock}
                    </button>
                    <button
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded border border-stone-200 dark:border-stone-700 px-3 py-1 text-sm disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                    >
                      {t.nextBlock} →
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </Card>

        <Card title={t.addressHistory} bodyClassName="">
          {history.length === 0 ? (
            <p className="p-4 text-sm text-stone-600 dark:text-stone-400">{t.noData}</p>
          ) : (
            <Table
              head={[t.block, t.share, t.amount]}
              rows={history.map((item) => [
                <a key="block" className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${item.block.height}`}>
                  #{item.block.height}
                </a>,
                <ShortAddress key="share" address={item.share.address} />,
                <Nex key="amount" value={item.share.amountWei} />,
              ])}
            />
          )}
        </Card>
      </div>
    </>
  );
}