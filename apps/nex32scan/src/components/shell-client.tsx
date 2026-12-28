'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Lang } from '@/i18n';
import { formatNex, shortHash } from '@/lib/format';
import { LINK_CLASS } from './table-bits';
export { RelativeTime } from './live';
export { LINK_CLASS, AddressCell, Badge, ShortAddress } from './table-bits';

/** Route segment → supported language (anything else falls back to English). */
export function langFrom(value: string): Lang {
  return value === 'th' ? 'th' : 'en';
}

/** Panel used for every grouped section of the explorer. */
export function Card({
  title,
  action,
  children,
  bodyClassName = 'p-4',
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  bodyClassName?: string;
}) {
  return (
    <section className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-sm transition-colors">
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 px-4 py-2.5">
          <h2 className="text-sm font-semibold tracking-wide text-stone-900 dark:text-stone-100">{title}</h2>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** One cell of the global stat bar. */
export function Stat({ label, value, hint }: { label: string; value: string; hint?: ReactNode }) {
  return (
    <div className="px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-stone-500 dark:text-stone-400">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">{value}</div>
      {hint ? <div className="text-xs text-stone-600 dark:text-stone-400">{hint}</div> : null}
    </div>
  );
}

/** Striped table used by every listing page (head labels + row cells). */
export function Table({ head, rows }: { head: readonly string[]; rows: readonly ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm dark:text-stone-100">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-stone-500 dark:text-stone-400">
            {head.map((label, index) => (
              <th key={`${label}-${index}`} className="px-4 py-2 font-medium dark:text-stone-700">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, rowIndex) => (
            <tr key={rowIndex} className="border-t border-stone-200 dark:border-stone-800 hover:bg-stone-900 dark:hover:bg-stone-700">
              {cells.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-4 py-2 align-middle dark:text-stone-300">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Monospace hash cell with the full value in the tooltip. */
export function HashValue({ value, href, className = '' }: { value: string | null | undefined; href?: string; className?: string }) {
  if (!value) return <span className="text-stone-500 dark:text-stone-400">—</span>;
  const label = <span className={`font-mono text-xs ${className}`}>{shortHash(value)}</span>;
  return href ? (
    <Link href={href} title={value} className={LINK_CLASS}>
      {label}
    </Link>
  ) : (
    <span title={value}>{label}</span>
  );
}

/** NEX amount rendered from wei without float rounding. */
export function Nex({ value }: { value: bigint | string }) {
  let wei: bigint;
  try {
    wei = typeof value === 'bigint' ? value : BigInt(value);
  } catch {
    return <span>—</span>;
  }
  return <span>{formatNex(wei)} NEX</span>;
}

/** Empty list state: message comes pre-translated from the caller. */
export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span aria-hidden className="text-2xl text-stone-300 dark:text-stone-600">○</span>
      <p className="text-sm text-stone-600 dark:text-stone-400">{message}</p>
    </div>
  );
}

/** Failure state: title + hint come pre-translated from the caller. */
export function ErrorState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center" role="alert">
      <span aria-hidden className="text-2xl text-stone-300 dark:text-stone-600">△</span>
      <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{title}</p>
      {hint ? <p className="text-xs text-stone-600 dark:text-stone-400">{hint}</p> : null}
    </div>
  );
}

// (re-exports moved to top)