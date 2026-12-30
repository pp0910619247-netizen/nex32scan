/**
 * Pure scaling behind the SVG charts. UI-free so it unit-tests in Node.
 * Display-only: exact accounting stays in `lib/reward` (bigint wei).
 */

/** Normalize values into bar heights within `0..maxHeight` (flat zero when all are 0). */
export function scaleBars(values: readonly number[], maxHeight: number): number[] {
  const peak = Math.max(0, ...values);
  if (peak <= 0 || maxHeight <= 0) return values.map(() => 0);
  return values.map((value) => Math.max(0, Math.min(maxHeight, (Math.max(0, value) / peak) * maxHeight)));
}

/** Evenly spaced x-centers for `count` bars across `width`. */
export function barCenters(count: number, width: number): number[] {
  if (count <= 0 || width <= 0) return [];
  const slot = width / count;
  return Array.from({ length: count }, (_, index) => slot * index + slot / 2);
}

const WEI_PER_NEX = 10n ** 18n;

/** Integer step multipliers that read cleanly on a chart axis. */
const NICE_STEPS = [1, 2, 3, 4, 5, 6, 8, 10] as const;

/**
 * Clean linear axis for NEX reward charts, computed in bigint wei so labels
 * never pick up floating-point dust (e.g. 262,749.999999999).
 *
 * The top tick is rounded up to a readable step (multiples of 1/2/3/4/5/6/8/10
 * times a power of ten) and the zero line stays at the bottom, so every bar or
 * point keeps its true proportion to the labelled axis.
 */
export function niceRewardAxis(
  maxWei: bigint,
  intervals = 4,
): { axisMaxWei: bigint; ticksWei: bigint[] } {
  const count = Math.max(1, Math.floor(intervals));
  if (maxWei <= 0n) {
    return { axisMaxWei: 0n, ticksWei: Array.from({ length: count + 1 }, () => 0n) };
  }

  // Smallest whole NEX amount that covers the peak, then a readable step.
  const peakNex = Number((maxWei + WEI_PER_NEX - 1n) / WEI_PER_NEX);
  const rawStep = peakNex / count;
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, rawStep)));
  let stepNex = magnitude * 10;
  for (const factor of NICE_STEPS) {
    const candidate = factor * magnitude;
    if (candidate >= rawStep) {
      stepNex = candidate;
      break;
    }
  }

  const stepWei = BigInt(Math.round(stepNex)) * WEI_PER_NEX;
  const ticksWei = Array.from({ length: count + 1 }, (_, index) => stepWei * BigInt(index));
  return { axisMaxWei: stepWei * BigInt(count), ticksWei };
}

/** Exact bigint wei ratio as a float in `0..1` (for SVG pixel scaling only). */
export function weiRatio(valueWei: bigint, maxWei: bigint): number {
  if (maxWei <= 0n) return 0;
  const clamped = valueWei < 0n ? 0n : valueWei > maxWei ? maxWei : valueWei;
  const SCALE = 1_000_000n;
  return Number((clamped * SCALE) / maxWei) / Number(SCALE);
}
