import { describe, expect, it } from 'vitest';
import type { QuizExplorerBlock } from '@nexus/indexer';

import { toBlocksTableRows } from './blocks-table-rows';
import { scheduledBlockReward } from './reward';

function block(overrides: Partial<QuizExplorerBlock> = {}): QuizExplorerBlock {
  return {
    height: 1,
    blockHash: '0xh',
    parentHash: '0xp',
    timestamp: 1_700_000_000_000,
    difficultyBits: 12,
    isHard: false,
    isMilestone: false,
    attempts: 10,
    miner: '0xaaa',
    questionId: 'q',
    disciplineId: 'math',
    disciplineTh: 'คณิตศาสตร์',
    disciplineEn: 'Mathematics',
    promptTh: 'คำถามไทย',
    promptEn: 'English question',
    options: ['a', 'b'],
    contentHash: '0xc',
    revealedAnswerIndex: 0,
    revealedAnswerText: 'ก',
    revealedAnswerTextEn: 'a',
    answerCommitment: '0xs',
    totalAnswers: 3,
    correctAnswers: 2,
    winnerMiner: '0xwinner',
    ...overrides,
  } as QuizExplorerBlock;
}

describe('toBlocksTableRows (RSC-safe row mapping)', () => {
  it('returns newest first (happy path)', () => {
    const rows = toBlocksTableRows([block({ height: 1 }), block({ height: 2 }), block({ height: 3 })]);
    expect(rows.map((row) => row.height)).toEqual([3, 2, 1]);
  });

  it('produces only JSON-serializable primitives (edge)', () => {
    const rows = toBlocksTableRows([block({ height: 1, isHard: true, isMilestone: true })]);
    expect(JSON.parse(JSON.stringify(rows))).toEqual(rows);
    expect(typeof rows[0]!.miner).toBe('string');
    expect(rows[0]!.isHard).toBe(true);
    expect(rows[0]!.isMilestone).toBe(true);
  });

  it('carries the scheduled reward as a wei string inside the genesis era, null after it (edge)', () => {
    const [inEra] = toBlocksTableRows([block({ height: 1 })]);
    expect(inEra!.rewardWei).toBe(scheduledBlockReward(1)!.rewardWei.toString());
    expect(BigInt(inEra!.rewardWei!)).toBeGreaterThan(0n);

    const [afterEra] = toBlocksTableRows([block({ height: 10_001 })]);
    expect(afterEra!.rewardWei).toBeNull();
  });

  it('shows the question, the revealed correct answer, and the winner in the page language', () => {
    const [enRow] = toBlocksTableRows([block()], 'en');
    expect(enRow!.prompt).toBe('English question');
    expect(enRow!.correctAnswer).toBe('a');
    expect(enRow!.winner).toBe('0xwinner');
    expect(enRow!.winnerFallback).toBe(false);

    const [thRow] = toBlocksTableRows([block()], 'th');
    expect(thRow!.prompt).toBe('คำถามไทย');
    expect(thRow!.correctAnswer).toBe('ก');
  });

  it('shows a pending answer instead of guessing when the block is not revealed', () => {
    const [row] = toBlocksTableRows([
      block({ revealedAnswerIndex: null, revealedAnswerText: null, revealedAnswerTextEn: null }),
    ]);
    expect(row!.correctAnswer).toBeNull();
  });

  it('marks the first answerer as fallback winner when nobody answered correctly', () => {
    const [row] = toBlocksTableRows([
      block({
        winnerMiner: null,
        totalAnswers: 2,
        correctAnswers: 0,
        answers: [
          { miner: '0xfirst', choice: 1, correct: false, answeredAt: 1, commitmentHash: '0x1' },
          { miner: '0xsecond', choice: 0, correct: false, answeredAt: 2, commitmentHash: '0x2' },
        ],
      }),
    ]);
    expect(row!.winner).toBe('0xfirst');
    expect(row!.winnerFallback).toBe(true);
  });
});
