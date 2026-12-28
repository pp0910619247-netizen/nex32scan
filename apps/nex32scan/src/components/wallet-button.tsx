'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/i18n';
import type { messages } from '@/i18n';
import {
  AMOY_TEST_DEPLOYMENTS,
  MAINNET_DEPLOYMENTS,
  isAmoyTestMode,
} from '@/lib/chain-contracts';

type Dict = (typeof messages)[Lang];

/** Minimal EIP-1193 provider surface injected by MetaMask. */
interface EthereumProvider {
  request(args: { method: string; params?: unknown[] | unknown }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
  isMetaMask?: boolean;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

// Expected chain follows the single explorer mode switch: mainnet 0x89 (137)
// by default, Amoy testnet 0x13882 (80002) only in amoy-test mode.
const POLYGON_HEX = isAmoyTestMode() ? '0x13882' : '0x89';
const POLYGONSCAN = isAmoyTestMode() ? 'https://amoy.polygonscan.com' : 'https://polygonscan.com';
// First 4 bytes of keccak256(signature) — verified constants, no lib needed.
const SEL = {
  balanceOf: '0x70a08231',
  releasable: '0xfbccedae',
  release: '0x86d1a69f',
  beneficiary: '0x38af3eed',
} as const;

function pad32(hex: string): string {
  const clean = hex.replace(/^0x/, '').toLowerCase();
  return '0'.repeat(64 - clean.length) + clean;
}

function encodeAddress(addr: string): string {
  return pad32(addr.replace(/^0x/, ''));
}

function decodeUint(hex: string | null | undefined): bigint | null {
  if (!hex || hex === '0x') return null;
  const clean = hex.replace(/^0x/, '');
  if (clean.length < 64) return null;
  try {
    return BigInt('0x' + clean.slice(0, 64));
  } catch {
    return null;
  }
}

function decodeAddress(hex: string | null | undefined): string | null {
  if (!hex || hex === '0x') return null;
  const clean = hex.replace(/^0x/, '');
  if (clean.length < 64) return null;
  return '0x' + clean.slice(24, 64).toLowerCase();
}

function formatWei(wei: bigint, digits = 4): string {
  const abs = wei < 0n ? -wei : wei;
  const whole = abs / 1_000_000_000_000_000_000n;
  const frac = abs % 1_000_000_000_000_000_000n;
  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (frac === 0n) return wholeStr;
  const fracStr = frac.toString().padStart(18, '0').slice(0, digits).replace(/0+$/, '');
  return fracStr ? `${wholeStr}.${fracStr}` : wholeStr;
}

function shortAddr(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

interface ContractAddresses {
  token: string | null;
  teamVesting: string | null;
}

function readAddresses(): ContractAddresses {
  // NEXT_PUBLIC_* vars are inlined into the browser bundle at build time, but
  // only when read as literal `process.env.NEXT_PUBLIC_*` references. Reading
  // the whole `process.env` object (or indexing it dynamically) leaves a bare
  // `process` reference in this client component, which throws in the browser.
  // Non-NEXT_PUBLIC_* fallback keys are dropped: they were never reachable
  // from the browser bundle.
  const pick = (values: Array<string | undefined>): string | null => {
    for (const value of values) {
      const v = value?.trim();
      if (v && /^0x[0-9a-fA-F]{40}$/.test(v)) return v.toLowerCase();
    }
    return null;
  };
  // Fall back to the deployment registry for the active mode when no env
  // override is baked in: mainnet records the real contracts (2026-12-27),
  // while the Amoy registry is still empty, so amoy mode without env keeps
  // the honest "pending" state instead of inventing an address.
  const registry = isAmoyTestMode() ? AMOY_TEST_DEPLOYMENTS : MAINNET_DEPLOYMENTS;
  const fromRegistry = (name: string): string | undefined =>
    registry.find((deployment) => deployment.name === name)?.address;
  return {
    token: pick([process.env.NEXT_PUBLIC_NEXUS_TOKEN_ADDRESS, fromRegistry('NexToken')]),
    teamVesting: pick([
      process.env.NEXT_PUBLIC_NEXUS_TEAM_VESTING_ADDRESS,
      fromRegistry('TeamVesting'),
    ]),
  };
}

/**
 * Header wallet chrome: connect (MetaMask), live POL + NEX balances, and a
 * claim button that is only active when the connected wallet is the vesting
 * beneficiary with a releasable amount. Everything else is an honest disabled
 * state — never a fake balance or a dead transaction (AGENTS.md §6, §8).
 */
export function WalletButton({ t }: { t: Dict; lang: Lang }) {
  const [provider, setProvider] = useState<EthereumProvider | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [pol, setPol] = useState<string>('—');
  const [nex, setNex] = useState<string>('—');
  const [claimable, setClaimable] = useState<bigint | null>(null);
  const [isBeneficiary, setIsBeneficiary] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const addresses = useRef<ContractAddresses>(readAddresses());

  const installed = provider !== null;
  const wrongChain = account !== null && chainId !== null && chainId !== POLYGON_HEX;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const eth = window.ethereum ?? null;
    setProvider(eth);
    if (!eth) return;

    const onAccounts = (accts: unknown) => {
      const list = Array.isArray(accts) ? (accts as string[]) : [];
      setAccount(list.length > 0 ? list[0]?.toLowerCase() ?? null : null);
    };
    const onChain = (cid: unknown) => setChainId(typeof cid === 'string' ? cid : null);

    eth.request({ method: 'eth_accounts' })
      .then(onAccounts)
      .catch(() => setAccount(null));
    eth.request({ method: 'eth_chainId' })
      .then((cid) => setChainId(typeof cid === 'string' ? cid : null))
      .catch(() => setChainId(null));
    eth.on?.('accountsChanged', onAccounts);
    eth.on?.('chainChanged', onChain);
    return () => {
      eth.removeListener?.('accountsChanged', onAccounts);
      eth.removeListener?.('chainChanged', onChain);
    };
  }, []);

  // Refresh balances whenever account/chain changes.
  useEffect(() => {
    if (!provider || !account || chainId !== POLYGON_HEX) {
      setPol('—');
      setNex('—');
      setClaimable(null);
      setIsBeneficiary(false);
      return;
    }
    let cancelled = false;

    const call = async (method: string, params?: unknown[]): Promise<unknown> =>
      provider.request({ method, params });

    void (async () => {
      try {
        const polWei = (await call('eth_getBalance', [account, 'latest'])) as string;
        if (!cancelled) setPol(formatWei(decodeUint(polWei) ?? 0n));
      } catch {
        if (!cancelled) setPol('—');
      }
      const tok = addresses.current.token;
      if (tok) {
        try {
          const nexHex = (await call('eth_call', [
            { to: tok, data: SEL.balanceOf + encodeAddress(account) },
            'latest',
          ])) as string;
          if (!cancelled) setNex(formatWei(decodeUint(nexHex) ?? 0n));
        } catch {
          if (!cancelled) setNex('—');
        }
      } else if (!cancelled) {
        setNex(t.walletPending);
      }
      const vest = addresses.current.teamVesting;
      if (vest) {
        try {
          const [relHex, benHex] = await Promise.all([
            call('eth_call', [{ to: vest, data: SEL.releasable }, 'latest']) as Promise<string>,
            call('eth_call', [{ to: vest, data: SEL.beneficiary }, 'latest']) as Promise<string>,
          ]);
          if (cancelled) return;
          const rel = decodeUint(relHex);
          const ben = decodeAddress(benHex);
          setClaimable(rel);
          setIsBeneficiary(ben !== null && ben === account);
        } catch {
          if (!cancelled) {
            setClaimable(null);
            setIsBeneficiary(false);
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [provider, account, chainId, t.walletPending]);

  // Close dropdown on outside click.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  const connect = useCallback(async () => {
    if (!provider) return;
    setConnecting(true);
    try {
      const accts = (await provider.request({ method: 'eth_requestAccounts' })) as string[];
      if (accts.length > 0) setAccount(accts[0]?.toLowerCase() ?? null);
    } catch {
      // user rejected — keep disconnected state
    } finally {
      setConnecting(false);
    }
  }, [provider]);

  const switchChain = useCallback(async () => {
    if (!provider) return;
    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: POLYGON_HEX }],
      });
    } catch {
      // chain not added / user rejected — button stays visible
    }
  }, [provider]);

  const claim = useCallback(async () => {
    if (!provider || !account || !addresses.current.teamVesting || !isBeneficiary || (claimable ?? 0n) <= 0n) return;
    setClaiming(true);
    try {
      await provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: account, to: addresses.current.teamVesting, data: SEL.release }],
      });
    } catch {
      // user rejected or tx failed — leave state, balances refresh on chain change
    } finally {
      setClaiming(false);
    }
  }, [provider, account, isBeneficiary, claimable]);

  const copyAddress = useCallback(() => {
    if (!account) return;
    void navigator.clipboard?.writeText(account).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }, [account]);

  const canClaim = isBeneficiary && (claimable ?? 0n) > 0n && !wrongChain;

  // --- Disconnected: single connect button (or install hint) ---------------
  if (account === null) {
    if (!installed) {
      return (
        <a
          href="https://metamask.io/download/"
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          title={t.walletInstall}
        >
          <span aria-hidden>◈</span>
          {t.walletInstall}
        </a>
      );
    }
    return (
      <button
        type="button"
        onClick={connect}
        disabled={connecting}
        className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-stone-900 shadow-sm transition hover:bg-amber-400 disabled:opacity-60"
      >
        <span aria-hidden>◈</span>
        {connecting ? t.walletConnecting : t.walletConnect}
      </button>
    );
  }

  // --- Connected: address + balances + claim + dropdown --------------------
  return (
    <div className="relative flex items-center gap-2" ref={menuRef}>
      {wrongChain ? (
        <button
          type="button"
          onClick={switchChain}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          title={isAmoyTestMode() ? t.amoyWalletWrongNetwork : t.walletWrongNetwork}
        >
          <span aria-hidden>⚠</span>
          {isAmoyTestMode() ? t.amoyWalletWrongNetwork : t.walletWrongNetwork}
        </button>
      ) : (
        <>
          <div className="hidden items-center gap-3 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs md:flex">
            <span className="flex items-center gap-1" title={`${t.walletBalance} ${t.walletPol}`}>
              <span className="font-mono font-semibold text-stone-800">{pol}</span>
              <span className="text-stone-400">{t.walletPol}</span>
            </span>
            <span className="h-3 w-px bg-stone-200" />
            <span className="flex items-center gap-1" title={`${t.walletBalance} ${t.walletNex}`}>
              <span className="font-mono font-semibold text-amber-700">{nex}</span>
              <span className="text-stone-400">{t.walletNex}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={claim}
            disabled={!canClaim || claiming}
            title={canClaim ? `${t.walletClaimable}: ${formatWei(claimable ?? 0n)} NEX` : t.walletNothingToClaim}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-bold text-stone-900 shadow-sm transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {claiming ? t.walletClaiming : t.walletClaim}
          </button>
        </>
      )}

      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-stone-800 hover:border-amber-300"
        title={account}
      >
        <span className="inline-block h-2 w-2 rounded-full bg-green-500" aria-hidden />
        {shortAddr(account)}
        <span aria-hidden className="text-stone-400">▾</span>
      </button>

      {menuOpen ? (
        <div className="absolute right-0 top-full z-50 mt-1.5 w-52 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-lg">
          <button
            type="button"
            onClick={copyAddress}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-stone-700 hover:bg-amber-50"
          >
            <span aria-hidden>⧉</span>
            {copied ? t.walletCopied : t.walletCopy}
          </button>
          <a
            href={`${POLYGONSCAN}/address/${account}`}
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center gap-2 px-3 py-2 text-xs text-stone-700 hover:bg-amber-50"
          >
            <span aria-hidden>↗</span>
            {t.walletViewOnScan}
          </a>
          <button
            type="button"
            onClick={() => {
              setAccount(null);
              setMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 border-t border-stone-100 px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50"
          >
            <span aria-hidden>⏻</span>
            {t.walletDisconnect}
          </button>
        </div>
      ) : null}
    </div>
  );
}
