import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AddressCell, Badge, Card, HashValue, Shell, ShortAddress, Table, Nex, langFrom } from '@/components/shell';
import { HashChip } from '@/components/hash-chip';
import { RelativeTime } from '@/components/live';
import { dictionary, fill, timeWords } from '@/i18n';
import { indexer } from '@/lib/explorer';
import { formatCount, formatNex, optionText, optionsFor, revealedTextFor, truncate } from '@/lib/format';
import { GENESIS_FACTS, scheduledBlockReward } from '@/lib/reward';
import { pageAlternates } from '@/lib/seo';
import { isAmoyTestMode } from '@/lib/chain-contracts';

/** True when `miner` is the block's fastest correct answerer (case-insensitive). */
function isWinner(winner: string | null | undefined, miner: string): boolean {
  return Boolean(winner) && winner?.toLowerCase() === miner.toLowerCase();
}

export function generateMetadata({ params }: { params: { lang: string; height: string } }): Metadata {
  return { alternates: pageAlternates(langFrom(params.lang), `/block/${params.height}`) };
}

export default async function Page({ params }: { params: { lang: string; height: string } }) {
  const lang = langFrom(params.lang);
  const t = dictionary(lang);
  const words = timeWords(lang);
  const height = Number(params.height);
  if (!Number.isSafeInteger(height) || height < 1) notFound();
  const explorer = await indexer();
  const [block, snapshot] = await Promise.all([explorer.getQuizBlock(height), explorer.snapshot()]);

  // Sealed quiz-chain block (commit-reveal): available in every source mode.
  if (block) {
    const latest = snapshot.stats.latestBlockHeight;
    const answers = block.answers ?? [];
    // Fallback rule: nobody answered correctly (but at least one answer exists)
    // → the first answerer takes the whole block reward.
    const fallback = block.totalAnswers > 0 && block.correctAnswers === 0;
    const reward = scheduledBlockReward(block.height, fallback ? 'no-correct-answer' : 'standard');
    // EN option texts are display-only (node/snapshot derive them); Thai wins
    // when a legacy source has no EN yet.
    const options = optionsFor(block, lang);
    const poolRecipients = answers.filter((answer) => answer.correct);
    const winnerMiner = block.winnerMiner ?? (fallback ? (answers[0]?.miner ?? null) : null);
    const treasuryLabel = fallback ? t.blockRewardTreasuryFallback : t.blockRewardTreasury;
    const winnerLabel = fallback ? t.blockRewardWinnerFallback : t.blockRewardWinner;
    const poolLabel = fallback ? t.blockRewardPoolFallback : t.blockRewardPool;
    const eraFrom = reward ? reward.era * GENESIS_FACTS.halvingInterval + GENESIS_FACTS.startBlock : 0;
    const eraTo = reward ? eraFrom + GENESIS_FACTS.halvingInterval - 1 : 0;

    return (
      <Shell lang={lang}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            {t.block} <span className="font-mono">#{formatCount(height)}</span>
          </h1>
          <div className="flex items-center gap-3 text-sm">
            {height > 1 ? (
              <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${height - 1}`}>
                ← {t.previousBlock}
              </Link>
            ) : null}
            {height < latest ? (
              <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${height + 1}`}>
                {t.nextBlock} →
              </Link>
            ) : null}
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone="soft">{lang === 'th' ? block.disciplineTh : block.disciplineEn}</Badge>
          {block.isHard ? <Badge tone="outline">{t.hard}</Badge> : null}
          {block.isMilestone ? <Badge tone="solid">{t.milestone}</Badge> : null}
          <Badge tone={block.revealedAnswerIndex === null ? 'muted' : 'solid'}>
            {block.revealedAnswerIndex === null
              ? t.notRevealed
              : `${t.publicAnswer}: ${truncate(revealedTextFor(block, lang) ?? t.answerUnknown, 60)}`}
          </Badge>
          <span className="inline-flex items-center gap-1.5 rounded border border-gold/60 bg-gold/10 px-2 py-0.5 text-xs text-stone-800 dark:text-stone-100">
            <span className="font-medium">{t.winnerLine}:</span>
            {winnerMiner ? (
              <>
                <AddressCell address={winnerMiner} lang={lang} />
                {fallback ? <Badge tone="soft">{t.winnerFallback}</Badge> : null}
              </>
            ) : (
              <span className="text-stone-500 dark:text-stone-400">
                {block.revealedAnswerIndex === null ? t.winnerPending : t.winnerNone}
              </span>
            )}
          </span>
        </div>

        <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0 space-y-4">
            <Card title={t.blockOverview}>
              <dl className="grid min-w-0 gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
                <dt className="text-stone-600 dark:text-stone-400">{t.timestamp}</dt>
                <dd className="min-w-0 break-all text-stone-800 dark:text-stone-200">
                  <RelativeTime timestamp={block.timestamp} words={words} />{' '}
                  <span className="text-xs text-stone-500 dark:text-stone-400">{new Date(block.timestamp).toISOString()}</span>
                </dd>
                <dt className="text-stone-600 dark:text-stone-400">{t.blockAttempts}</dt>
                <dd className="text-stone-800 dark:text-stone-200">{formatCount(block.attempts)}</dd>
                <dt className="text-stone-600 dark:text-stone-400">{t.tableAnswers}</dt>
                <dd className="text-stone-800 dark:text-stone-200">
                  {formatCount(block.totalAnswers)} · {t.correct}: {formatCount(block.correctAnswers)}
                </dd>
                <dt className="text-stone-600 dark:text-stone-400">{t.tableMiner}</dt>
                <dd className="min-w-0 break-all">
                  <AddressCell address={block.miner} lang={lang} />
                </dd>
                <dt className="text-stone-600 dark:text-stone-400">{t.statDifficulty}</dt>
                <dd className="text-stone-800 dark:text-stone-200">{formatCount(block.difficultyBits)} bits</dd>
                <dt className="text-stone-600 dark:text-stone-400">{t.blockHash}</dt>
                <dd className="min-w-0">
                  <HashChip value={block.blockHash} copyLabel={t.copy} copiedLabel={t.copied} />
                </dd>
                <dt className="text-stone-600 dark:text-stone-400">{t.parentHash}</dt>
                <dd className="min-w-0">
                  {height > 1 ? (
                    <HashChip
                      value={block.parentHash}
                      href={`/${lang}/block/${height - 1}`}
                      copyLabel={t.copy}
                      copiedLabel={t.copied}
                    />
                  ) : (
                    <HashChip value={block.parentHash} copyLabel={t.copy} copiedLabel={t.copied} />
                  )}
                </dd>
              </dl>
            </Card>

            {/* Reward Split - Gold Animation */}
            <Card title={t.blockRewardSplit}>
              {reward ? (
                <div className="min-w-0 space-y-4">
                  <div className="flex flex-wrap items-center justify-center gap-4 py-4">
                    <div className="flex min-w-0 flex-col items-center">
                      <div className="w-20 h-20 rounded-full bg-gold/20 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-gold animate-pulse" />
                      </div>
                      <span className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-300">{treasuryLabel}</span>
                      <span className="text-lg font-bold text-gold">{formatNex(reward.impactTreasuryWei)} NEX</span>
                      <span className="text-xs text-stone-500 dark:text-stone-400">{fallback ? '0%' : '10%'}</span>
                    </div>
                    <span className="text-2xl text-gold animate-bounce">→</span>
                    <div className="flex min-w-0 flex-col items-center">
                      <div className="w-20 h-20 rounded-full bg-gold/20 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-gold animate-pulse" />
                      </div>
                      <span className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-300">{winnerLabel}</span>
                      <span className="text-lg font-bold text-gold">{formatNex(reward.winnerWei)} NEX</span>
                      <span className="text-xs text-stone-500 dark:text-stone-400">{fallback ? '100%' : '40%'}</span>
                    </div>
                    <span className="text-2xl text-gold animate-bounce">→</span>
                    <div className="flex min-w-0 flex-col items-center">
                      <div className="w-20 h-20 rounded-full bg-gold/20 flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-gold animate-pulse" />
                      </div>
                      <span className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-300">{poolLabel}</span>
                      <span className="text-lg font-bold text-gold">{formatNex(reward.coMinersWei)} NEX</span>
                      <span className="text-xs text-stone-500 dark:text-stone-400">{fallback ? '0%' : '60%'}</span>
                    </div>
                  </div>
                  <p className="text-center text-xs text-stone-500 dark:text-stone-400">
                    {fallback ? t.blockWinnerBadgeFallback : t.blockWinnerBadge}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-stone-600 dark:text-stone-400 text-center">{t.rewardOutsideEra}</p>
              )}
            </Card>

            {/* Genesis Reward Split */}
            <Card title={t.blockGenesisRewardSplit}>
              <div className="flex flex-wrap items-center justify-center gap-4 py-4">
                <div className="flex min-w-0 flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-gold/20 flex items-center justify-center">
                    <span className="text-2xl font-bold text-gold">10%</span>
                  </div>
                  <span className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-300">{t.blockRewardTreasury}</span>
                </div>
                <span className="text-xl text-gold">+</span>
                <div className="flex min-w-0 flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-gold/20 flex items-center justify-center">
                    <span className="text-2xl font-bold text-gold">40%</span>
                  </div>
                  <span className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-300">{t.blockRewardWinner}</span>
                </div>
                <span className="text-xl text-gold">+</span>
                <div className="flex min-w-0 flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-gold/20 flex items-center justify-center">
                    <span className="text-2xl font-bold text-gold">60%</span>
                  </div>
                  <span className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-300">{t.blockRewardPool}</span>
                </div>
                <span className="text-xl text-gold">=</span>
                <div className="flex min-w-0 flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-gold/30 flex items-center justify-center">
                    <span className="text-2xl font-bold text-gold">100%</span>
                  </div>
                  <span className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-300">{t.total}</span>
                </div>
              </div>
              <p className="text-center text-xs text-stone-500 dark:text-stone-400">
                Genesis block (blocks 1–10,000) reward distribution
              </p>
              <p className="mt-2 text-center text-xs text-stone-500 dark:text-stone-400">
                {t.fallbackRuleNote}
              </p>
            </Card>

            <Card
              title={t.problem}
              action={
                <Link
                  className="text-xs text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover"
                  href={`/${lang}/problem/${height}`}
                >
                  {t.problem} #{formatCount(height)} →
                </Link>
              }
            >
              <p className="mb-3 text-sm text-stone-800 dark:text-stone-200">
                {lang === 'th' ? block.promptTh : block.promptEn}
              </p>
              <p className="mb-3 text-xs text-stone-500 dark:text-stone-400">{lang === 'th' ? block.promptEn : block.promptTh}</p>
              <ol className="grid gap-1.5">
                {options.map((option, index) => (
                  <li
                    key={index}
                    className={
                      index === block.revealedAnswerIndex
                        ? 'rounded bg-gold/20 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100 border border-gold'
                        : 'rounded px-3 py-1.5 text-sm text-stone-700 dark:text-stone-300'
                    }
                  >
                    {option}
                    {index === block.revealedAnswerIndex ? ' ✓' : ''}
                  </li>
                ))}
              </ol>
              <dl className="mt-4 grid min-w-0 gap-x-6 gap-y-2 text-xs sm:grid-cols-[10rem_minmax(0,1fr)]">
                <dt className="text-stone-600 dark:text-stone-400">{t.answerProof}</dt>
                <dd className="break-all font-mono text-stone-700 dark:text-stone-300">{block.answerCommitment ?? '—'}</dd>
                <dt className="text-stone-600 dark:text-stone-400">{t.contentHash}</dt>
                <dd className="break-all font-mono text-stone-700 dark:text-stone-300">{block.contentHash}</dd>
              </dl>
            </Card>

            <Card title={`${t.blockAnswersInBlock} · ${formatCount(block.totalAnswers)}`} bodyClassName="">
              {answers.length === 0 ? (
                <p className="p-4 text-sm text-stone-600 dark:text-stone-400">{t.noData}</p>
              ) : (
                <Table
                  head={[t.tableMiner, t.tableChoice, t.tableResult, t.timestamp, t.tableCommitment]}
                  rows={answers.map((answer) => [
                    <div key="miner" className="flex flex-wrap items-center gap-2">
                      <AddressCell address={answer.miner} lang={lang} />
                      {isWinner(winnerMiner, answer.miner) ? <Badge tone="solid">{t.winner}</Badge> : null}
                    </div>,
                    <span key="choice" className="text-stone-800 dark:text-stone-200">
                      {truncate(optionText(options, answer.choice) ?? t.answerUnknown, 48)}
                    </span>,
                    <Badge key="result" tone={answer.correct ? 'solid' : 'outline'}>
                      {answer.correct ? t.correct : t.incorrect}
                    </Badge>,
                    <RelativeTime key="at" timestamp={answer.answeredAt} words={words} />,
                    <HashValue key="commit" value={answer.commitmentHash} />,
                  ])}
                />
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="min-w-0 space-y-4">
            <Card title={t.rewardSchedule}>
              {reward ? (
                <div className="space-y-2 text-sm">
                  <dl className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-stone-600 dark:text-stone-400">{t.rewardTotal}</dt>
                      <dd className="text-stone-900 dark:text-stone-100">{formatNex(reward.rewardWei)} NEX</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-stone-600 dark:text-stone-400">{treasuryLabel}</dt>
                      <dd className="text-stone-900 dark:text-stone-100">{formatNex(reward.impactTreasuryWei)} NEX</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-stone-600 dark:text-stone-400">{winnerLabel}</dt>
                      <dd className="text-stone-900 dark:text-stone-100">{formatNex(reward.winnerWei)} NEX</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-stone-600 dark:text-stone-400">{poolLabel}</dt>
                      <dd className="text-stone-900 dark:text-stone-100">{formatNex(reward.coMinersWei)} NEX</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-stone-600 dark:text-stone-400">{t.winnerLine}</dt>
                      <dd className="flex flex-wrap items-center gap-2 text-stone-900 dark:text-stone-100">
                        {block.revealedAnswerIndex === null ? (
                          <span className="text-xs text-stone-500 dark:text-stone-400">{t.winnerPending}</span>
                        ) : winnerMiner ? (
                          <>
                            <AddressCell address={winnerMiner} lang={lang} />
                            {fallback ? <Badge tone="soft">{t.winnerFallback}</Badge> : null}
                          </>
                        ) : (
                          <span className="text-xs text-stone-500 dark:text-stone-400">{t.winnerNone}</span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <details className="group rounded border border-stone-200 dark:border-stone-700">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 [&::-webkit-details-marker]:hidden">
                      <span>{fill(t.poolRecipients, { count: formatCount(poolRecipients.length) })}</span>
                      <span aria-hidden="true" className="text-stone-500 dark:text-stone-400 transition-transform group-open:rotate-180">
                        ▾
                      </span>
                    </summary>
                    {poolRecipients.length === 0 ? (
                      <p className="border-t border-stone-200 dark:border-stone-700 px-3 py-2 text-xs text-stone-500 dark:text-stone-400">{t.poolRecipientsEmpty}</p>
                    ) : (
                      <ul className="max-h-64 overflow-y-auto border-t border-stone-200 dark:border-stone-700 text-xs">
                        {poolRecipients.map((answer, index) => (
                          <li key={index} className="flex items-center justify-between gap-2 px-3 py-1.5">
                            <AddressCell address={answer.miner} lang={lang} />
                            {isWinner(winnerMiner, answer.miner) ? <Badge tone="solid">{t.winner}</Badge> : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </details>

                  {fallback ? (
                    <p className="rounded bg-gold/10 px-3 py-2 text-xs text-stone-700 dark:text-stone-300">
                      {t.blockWinnerBadgeFallback}
                    </p>
                  ) : null}

                  <div className="space-y-1 pt-1 text-xs text-stone-500 dark:text-stone-400">
                    <p>
                      {fill(t.rewardEra, { era: reward.era, from: formatCount(eraFrom), to: formatCount(eraTo) })}
                    </p>
                    <p>{isAmoyTestMode() ? t.amoyScheduledNote : t.scheduledNote}</p>
                    {fallback ? (
                      <p>{t.fallbackRuleNote}</p>
                    ) : (
                      <>
                        <p>{t.winnerNote}</p>
                        <p>{t.poolNote}</p>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-stone-600 dark:text-stone-400">{t.rewardOutsideEra}</p>
              )}
            </Card>

            <Card title={t.blockRelatedBlocks}>
              <ul className="space-y-2 text-sm">
                {height > 1 && (
                  <li>
                    <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${height - 1}`}>
                      ← {t.block} #{formatCount(height - 1)}
                    </Link>
                  </li>
                )}
                {height < latest && (
                  <li>
                    <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${height + 1}`}>
                      {t.block} #{formatCount(height + 1)} →
                    </Link>
                  </li>
                )}
                {height > 1000 && (
                  <li>
                    <Link className="text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover" href={`/${lang}/block/${height - 1000}`}>
                      {t.block} #{formatCount(height - 1000)} ({t.previousEra})
                    </Link>
                  </li>
                )}
              </ul>
            </Card>

            <Card title={t.blockDisciplinesInBlock}>
              <div className="flex flex-wrap gap-2">
                <Badge tone="soft">{lang === 'th' ? block.disciplineTh : block.disciplineEn}</Badge>
                {block.disciplineTh && block.disciplineEn && block.disciplineTh !== block.disciplineEn && (
                  <Badge tone="muted">{lang === 'th' ? block.disciplineEn : block.disciplineTh}</Badge>
                )}
              </div>
            </Card>
          </div>
        </div>
      </Shell>
    );
  }

  // Legacy treasury-block layout (needs the paired problem-bank entry).
  const problems = await explorer.latestProblems(10000);
  const problem = problems.find((item) => item.blockHeight === height);
  const legacy = await explorer.getBlock(height);
  if (!legacy || !problem) notFound();
  return (
    <Shell lang={lang}>
      <h1 className="mb-6 text-2xl font-bold">
        {t.block} #{height}
      </h1>
      <h2 className="mb-2 text-xl">{t.problem}</h2>
      <p className="mb-2">{problem.statement.en}</p>
      <p className="mb-4 text-stone-600 dark:text-stone-400">{problem.statement.th}</p>
      <div className="mb-4 flex gap-2">
        {problem.disciplines.map((item) => (
          <Badge key={item} tone="soft">{item}</Badge>
        ))}
        <span>
          {t.difficulty}: {problem.difficulty}/10
        </span>
      </div>
      <div className="mb-4">
        {t.answer}: {legacy.revealed ? legacy.answerHash : t.notRevealed}
      </div>
      <p>
        {t.winner}: <ShortAddress address={legacy.winner} />
      </p>
      <p>
        {t.amount}: <Nex value={legacy.winnerAmountWei} />
      </p>
      <p>
        {t.impactAmount}: <Nex value={legacy.impactAmountWei} />
      </p>
      <Card title={t.miners} bodyClassName="">
        <Table
          head={[t.addressHistory, t.weight, t.share]}
          rows={legacy.miners.map((miner) => [
            <ShortAddress key="addr" address={miner.address} />,
            miner.weight.toString(),
            <Nex key="amount" value={miner.amountWei} />,
          ])}
        />
      </Card>
    </Shell>
  );
}