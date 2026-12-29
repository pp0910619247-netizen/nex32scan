/**
 * Blocks-list row mapping (pure, server-safe).
 *
 * The blocks page is a server component and the table is a client component,
 * so rows must be plain serializable data (strings/numbers/booleans only).
 * This module is the single place that maps indexer blocks to that shape,
 * which keeps the RSC boundary honest and lets a unit test prove it.
 */
import type { QuizExplorerBlock } from '@nexus/indexer';
import { revealedTextFor } from './format';
import { scheduledBlockReward } from './reward';

/** Plain (serializable) row shape consumed by the client blocks table. */
export interface BlocksTableRow {
  readonly height: number;
  readonly timestamp: number;
  readonly miner: string;
  readonly totalAnswers: number;
  readonly correctAnswers: number;
  readonly difficultyBits: number;
  readonly isHard: boolean;
  readonly isMilestone: boolean;
  /** Scheduled reward in wei as a decimal string (bigint is not serializable). */
  readonly rewardWei: string | null;
  /** Question text in the page language. */
  readonly prompt: string;
  /** Revealed correct answer text in the page language, null while pending. */
  readonly correctAnswer: string | null;
  /** Fastest correct answerer, or the first answerer under the no-correct fallback. */
  readonly winner: string | null;
  /** True when nobody answered correctly and the first answerer takes the reward. */
  readonly winnerFallback: boolean;
}

/** Newest first, one plain row per block. */
export function toBlocksTableRows(
  blocks: readonly QuizExplorerBlock[],
  lang: 'en' | 'th' = 'en',
): readonly BlocksTableRow[] {
  return blocks
    .slice()
    .reverse()
    .map((block) => {
      const reward = scheduledBlockReward(block.height);
      const answers = block.answers ?? [];
      // Same rule the block page uses: a sealed block with answers but zero
      // correct ones pays the first answerer (fallback winner).
      const fallback = block.totalAnswers > 0 && block.correctAnswers === 0;
      const winnerMiner = block.winnerMiner ?? (fallback ? (answers[0]?.miner ?? null) : null);
      const prompt = lang === 'th' ? block.promptTh : block.promptEn || block.promptTh;
      return {
        height: block.height,
        timestamp: block.timestamp,
        miner: block.miner,
        totalAnswers: block.totalAnswers,
        correctAnswers: block.correctAnswers,
        difficultyBits: block.difficultyBits,
        isHard: block.isHard,
        isMilestone: block.isMilestone,
        rewardWei: reward ? reward.rewardWei.toString() : null,
        prompt,
        correctAnswer: block.revealedAnswerIndex === null ? null : revealedTextFor(block, lang),
        winner: winnerMiner,
        winnerFallback: fallback && winnerMiner !== null,
      };
    });
}
