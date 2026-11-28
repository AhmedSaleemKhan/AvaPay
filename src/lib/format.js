import { formatEther, parseEther, ZeroAddress } from 'ethers';

/** Truncates (never rounds up), so we never show more money than exists. */
export function avax(wei, places = 4) {
  const [i, d = ''] = formatEther(wei).split('.');
  const dec = d.slice(0, places).replace(/0+$/, '');
  if (wei > 0n && i === '0' && !dec) return '<0.0001';
  return Number(i).toLocaleString('en-US') + (dec ? '.' + dec : '');
}

export function toWei(text) {
  const t = text.trim();
  if (!/^(\d+(\.\d{0,18})?|\.\d{1,18})$/.test(t)) throw new Error('Enter a valid amount');
  const wei = parseEther(t);
  if (wei <= 0n) throw new Error('Amount must be more than zero');
  return wei;
}

export const short = (a) => (a && a !== ZeroAddress ? `${a.slice(0, 6)}…${a.slice(-4)}` : '');
export const byteLength = (s) => new TextEncoder().encode(s).length;
export const when = (ts) =>
  new Date(ts * 1000).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const MESSAGES = {
  InsufficientBalance: 'Not enough money in your AvaPay balance. Deposit first.',
  InvalidRecipient: 'You can’t use this recipient.',
  InvalidUsername: 'Use 3–20 characters: a–z, 0–9 or _',
  UsernameTaken: 'That username is already taken.',
  AlreadyRegistered: 'This wallet already has a username.',
  TextTooLong: 'That text is too long.',
  RequestNotPending: 'This request is already closed.',
  PotLocked: 'Pot is still locked. Reach the goal or wait for the unlock date.',
  PotLimitReached: 'You’ve reached the limit of 20 pots.',
  ZeroAmount: 'Amount must be more than zero.',
};

export function friendlyError(e) {
  if (e?.code === 'ACTION_REJECTED' || e?.code === 4001 || e?.info?.error?.code === 4001) return 'You cancelled it in MetaMask.';
  if (e?.code === -32002 || e?.error?.code === -32002) return 'MetaMask already has a request open. Open the extension.';
  if (e?.revert?.name && MESSAGES[e.revert.name]) return MESSAGES[e.revert.name];
  if (e?.code === 'INSUFFICIENT_FUNDS' || /insufficient funds/i.test(e?.message || '')) return 'Your wallet needs more test AVAX (amount + gas).';
  return e?.shortMessage || e?.message || 'Something went wrong.';
}
