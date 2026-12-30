import { describe, expect, it } from 'vitest';

import { barCenters, niceRewardAxis, scaleBars, weiRatio } from './chart';

describe('scaleBars', () => {
  it('normalizes the peak to maxHeight (happy path)', () => {
    expect(scaleBars([0, 50, 100], 200)).toEqual([0, 100, 200]);
  });

  it('returns zeros for empty, flat or non-positive input (edge)', () => {
    expect(scaleBars([], 100)).toEqual([]);
    expect(scaleBars([0, 0], 100)).toEqual([0, 0]);
    expect(scaleBars([5], 0)).toEqual([0]);
  });

  it('clamps negatives instead of drawing below zero (edge)', () => {
    expect(scaleBars([-10, 10], 100)).toEqual([0, 100]);
  });
});

describe('niceRewardAxis', () => {
  it('rounds the 1,051 NEX peak up to a 1,200 NEX axis with 300 NEX ticks', () => {
    const axis = niceRewardAxis(1_051n * 10n ** 18n);
    expect(axis.axisMaxWei).toBe(1_200n * 10n ** 18n);
    expect(axis.ticksWei).toEqual([0n, 1n, 2n, 3n, 4n].map((n) => BigInt(n) * 300n * 10n ** 18n));
  });

  it('keeps ticks exact for small rewards (no float dust)', () => {
    // 2.0527... NEX peaks with whole-NEX ticks so a 1 NEX step is safe.
    const axis = niceRewardAxis(2_052_734_375_000_000_000n);
    expect(axis.axisMaxWei).toBe(4_000_000_000_000_000_000n);
    expect(axis.ticksWei).toEqual([0n, 1n, 2n, 3n, 4n].map((n) => n * 10n ** 18n));
  });

  it('handles empty/zero data without dividing by zero', () => {
    const axis = niceRewardAxis(0n);
    expect(axis.axisMaxWei).toBe(0n);
    expect(axis.ticksWei).toEqual([0n, 0n, 0n, 0n, 0n]);
    expect(weiRatio(10n, 0n)).toBe(0);
  });
});

describe('weiRatio', () => {
  it('maps bigint wei to exact 0..1 ratios and clamps out-of-range input', () => {
    const max = 1_200n * 10n ** 18n;
    expect(weiRatio(1_051n * 10n ** 18n, max)).toBeCloseTo(1051 / 1200, 6);
    expect(weiRatio(max + 1n, max)).toBe(1);
    expect(weiRatio(-5n, max)).toBe(0);
  });
});

describe('barCenters', () => {
  it('spaces centers evenly (happy path)', () => {
    expect(barCenters(4, 200)).toEqual([25, 75, 125, 175]);
  });

  it('returns empty for degenerate input (edge)', () => {
    expect(barCenters(0, 200)).toEqual([]);
    expect(barCenters(4, 0)).toEqual([]);
  });
});
