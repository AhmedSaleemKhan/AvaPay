import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserProvider, Contract, ZeroAddress, isAddress, getAddress } from 'ethers';
import { ABI } from './abi';
import { friendlyError } from './format';

const PAGE = 25;

export function useBank(wallet, address) {
  const { injected, account, onFuji } = wallet;
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [tx, setTx] = useState(null);
  const names = useRef(new Map());
  const latest = useRef(0);
  const sending = useRef(false);

  const provider = useMemo(() => (injected && onFuji ? new BrowserProvider(injected) : null), [injected, onFuji, account]);
  const reader = useMemo(() => (provider && address ? new Contract(address, ABI, provider) : null), [provider, address]);

  const nameOf = useCallback(async (a) => {
    if (names.current.get(a)) return names.current.get(a);
    const n = await reader.usernameOf(a);
    if (n) names.current.set(a, n);
    return n;
  }, [reader]);

  const refresh = useCallback(async () => {
    if (!reader || !account) return;
    const run = ++latest.current;
    try {
      if ((await provider.getCode(address)) === '0x') throw new Error('No contract found at this address on Fuji.');
      // getHistory returns at most 50 per call, so page through it.
      const historyPages = [];
      for (let off = 0; off < limit; off += 50) historyPages.push(reader.getHistory(account, off, Math.min(50, limit - off)));
      const [balance, walletBalance, username, pages, count, reqs, pots] = await Promise.all([
        reader.balanceOf(account), provider.getBalance(account), reader.usernameOf(account),
        Promise.all(historyPages), reader.historyCount(account),
        reader.getRequests(account, 0, 50), reader.getPots(account),
      ]);
      const history = pages.flatMap((p) => [...p]).map((r) => ({
        type: Number(r.txType), from: r.from, to: r.to, amount: r.amount, time: Number(r.timestamp), memo: r.memo,
      }));
      const requests = [...reqs].map((r) => ({
        id: Number(r.id), requester: r.requester, payer: r.payer, amount: r.amount,
        time: Number(r.createdAt), status: Number(r.status), note: r.note,
      }));
      const people = new Set([...history.flatMap((h) => [h.from, h.to]), ...requests.flatMap((r) => [r.requester, r.payer])]);
      const labels = Object.fromEntries(await Promise.all([...people].map(async (p) => [p, await nameOf(p)])));
      if (run !== latest.current) return;
      setData({
        owner: account, balance, walletBalance, username, history, historyCount: Number(count), requests, labels,
        pots: [...pots].map((p, id) => ({
          id, name: p.name, saved: p.saved, target: p.target, unlockTime: Number(p.unlockTime), closed: p.closed,
        })),
      });
      setLoadError('');
    } catch (e) {
      if (run === latest.current) setLoadError(friendlyError(e));
    }
  }, [reader, provider, account, address, limit, nameOf]);

  useEffect(() => { names.current.clear(); setData(null); setLimit(PAGE); setLoadError(''); }, [account, address]);

  useEffect(() => {
    refresh();
    const t = setInterval(() => { if (!document.hidden) refresh(); }, 10000);
    return () => { clearInterval(t); latest.current++; };
  }, [refresh]);

  /** Runs a contract write and drives the status popup. Resolves true on success. */
  const send = useCallback(async (label, method, args = [], overrides = {}) => {
    if (sending.current) return false;
    sending.current = true;
    setTx({ label, state: 'wallet' });
    let hash;
    try {
      const signer = await provider.getSigner(account);
      const sent = await new Contract(address, ABI, signer)[method](...args, overrides);
      hash = sent.hash;
      setTx({ label, state: 'pending', hash });
      await sent.wait();
      setTx({ label, state: 'done', hash });
      await refresh();
      return true;
    } catch (e) {
      // "Speed up" in MetaMask replaces the transaction; a successful replacement is still success.
      if (e?.code === 'TRANSACTION_REPLACED' && !e.cancelled && e.receipt?.status === 1) {
        setTx({ label, state: 'done', hash: e.receipt.hash });
        await refresh();
        return true;
      }
      setTx({ label, state: 'error', message: friendlyError(e), hash });
      return false;
    } finally { sending.current = false; }
  }, [provider, account, address, refresh]);

  /** Accepts "@name", "name" or a 0x address. */
  const resolve = useCallback(async (input) => {
    const v = input.trim();
    if (isAddress(v)) {
      const a = getAddress(v);
      return { address: a, username: await nameOf(a) };
    }
    const username = v.replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return null;
    const a = await reader.addressOf(username);
    return a === ZeroAddress ? null : { address: a, username };
  }, [reader, nameOf]);

  const current = data && data.owner === account ? data : null;
  return {
    data: current, loadError, refresh, send, resolve, tx, clearTx: () => setTx(null),
    loadMore: () => setLimit((l) => l + PAGE),
  };
}
