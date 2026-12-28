/**
 * Client-safe presentational bits shared by server pages and client tables.
 *
 * These live outside `shell.tsx` on purpose: `shell.tsx` pulls the server-side
 * chain snapshot and cannot be imported from a client component. Everything in
 * this module is pure (next/link + format helpers only), so it is safe in both
 * the server and the client module graphs.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { type Lang } from '@/i18n';
import { shortHash } from '@/lib/format';

/** Every link in the explorer: dark text with gold underline that darkens on hover. */
export const LINK_CLASS = 'text-stone-900 dark:text-stone-100 underline decoration-gold underline-offset-2 hover:decoration-gold-hover';

/**
 * Tone semantics stay identical to the legacy shell styles: hue carries
 * meaning — solid = the strongest statement (milestone, correct, winner),
 * outline = negative, muted = neutral, soft = neutral tag (discipline).
 */
const BADGE_TONES = {
  soft: 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300',
  /** Gold = positive/revealed: milestone, correct answer, winner. */
  solid: 'bg-gold text-gold-ink',
  outline: 'border border-stone-400 dark:border-stone-600 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300',
  muted: 'bg-stone-200 dark:bg-stone-700 text-stone-800 dark:text-stone-200',
} as const;

/** Small pill label (HARD, MILESTONE, correct/incorrect, …). */
export function Badge({ tone = 'muted', children }: { tone?: keyof typeof BADGE_TONES; children: ReactNode }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs ${BADGE_TONES[tone]}`}>{children}</span>;
}

/** `0x1234…abcd` address cell. */
export function ShortAddress({ address }: { address: string | null }) {
  return <span className="font-mono text-xs text-stone-700 dark:text-stone-300">{shortHash(address, 8, 6)}</span>;
}

/** Address cell that links to the address page whenever it is a real 0x address. */
export function AddressCell({ address, lang }: { address: string | null; lang: Lang }) {
  if (!address) return <span className="text-stone-500 dark:text-stone-400">—</span>;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return <ShortAddress address={address} />;
  return (
    <Link href={`/${lang}/address/${address.toLowerCase()}`} className={LINK_CLASS}>
      <ShortAddress address={address} />
    </Link>
  );
}
