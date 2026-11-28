import { useEffect, useState } from 'react';
import { formatEther } from 'ethers';
import { avax, toWei, short, byteLength, friendlyError } from '../lib/format';

function AmountInput({ value, onChange, max, maxLabel }) {
  return (
    <label className="field amount">
      <span>Amount (AVAX)</span>
      <input inputMode="decimal" placeholder="0.00" value={value} onChange={(e) => onChange(e.target.value.replace(',', '.'))} />
      <div className="chips">
        {['0.01', '0.1', '0.5'].map((v) => <button type="button" key={v} onClick={() => onChange(v)}>{v}</button>)}
        {max !== undefined && <button type="button" onClick={() => onChange(formatEther(max))}>Max</button>}
      </div>
      {max !== undefined && <small>{maxLabel}: {avax(max)} AVAX</small>}
    </label>
  );
}

/** Validates an amount and returns [wei, errorText]. */
function check(amount, max) {
  if (!amount) return [null, ''];
  try {
    const wei = toWei(amount);
    return max !== undefined && wei > max ? [null, 'Amount is higher than your balance'] : [wei, ''];
  } catch (e) { return [null, e.message]; }
}

export function CashForm({ kind, bank, onDone }) {
  const [amount, setAmount] = useState('');
  const isDeposit = kind === 'deposit';
  const max = isDeposit ? undefined : bank.data.balance;
  let [wei, error] = check(amount, max);
  if (isDeposit && wei && wei >= bank.data.walletBalance) [wei, error] = [null, 'Keep some AVAX in your wallet for gas'];
  const submit = async (e) => {
    e.preventDefault();
    const ok = isDeposit
      ? await bank.send('Deposit', 'deposit', [], { value: wei })
      : await bank.send('Withdraw', 'withdraw', [wei]);
    if (ok) onDone();
  };
  return (
    <form onSubmit={submit}>
      <AmountInput value={amount} onChange={setAmount} max={max} maxLabel="AvaPay balance" />
      {isDeposit && <small className="muted">Wallet: {avax(bank.data.walletBalance)} AVAX</small>}
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={!wei}>{isDeposit ? 'Deposit' : 'Withdraw to MetaMask'}</button>
    </form>
  );
}

/** mode: 'send' or 'request' */
export function PersonForm({ mode, bank, account, preset, onDone }) {
  const [to, setTo] = useState(preset?.to || '');
  const [amount, setAmount] = useState(preset?.amount || '');
  const [memo, setMemo] = useState(preset?.memo || '');
  const [found, setFound] = useState({ for: '', person: null, error: '' });
  const [review, setReview] = useState(false);

  useEffect(() => {
    if (!to.trim()) return;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const person = await bank.resolve(to);
        const error = !person ? 'No user found' : person.address === account ? 'That’s you' : '';
        if (live) setFound({ for: to, person: error ? null : person, error });
      } catch (e) { if (live) setFound({ for: to, person: null, error: friendlyError(e) }); }
    }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [to, bank.resolve, account]);

  const fresh = found.for === to && to.trim() !== '';
  const person = fresh ? found.person : null;
  const sending = mode === 'send';
  const max = sending ? bank.data.balance : undefined;
  const [wei, error] = check(amount, max);
  const memoTooLong = byteLength(memo) > 80;
  const ready = person && wei && !memoTooLong;
  const who = person ? (person.username ? '@' + person.username : short(person.address)) : '';

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    if (sending && !review) return setReview(true);
    const ok = sending
      ? await bank.send(`Send to ${who}`, 'transfer', [person.address, wei, memo])
      : await bank.send(`Request from ${who}`, 'requestMoney', [person.address, wei, memo]);
    if (ok) onDone();
  };

  if (review && ready) {
    return (
      <form onSubmit={submit}>
        <div className="review">
          <small>You’re sending</small>
          <strong>{amount} AVAX</strong>
          <span>to {who}</span>
          <code>{person.address}</code>
          {memo && <em>“{memo}”</em>}
        </div>
        <button className="btn primary">Confirm and send</button>
        <button type="button" className="btn ghost" onClick={() => setReview(false)}>Back</button>
      </form>
    );
  }

  return (
    <form onSubmit={submit}>
      <label className="field">
        <span>{sending ? 'Send to' : 'Request from'}</span>
        <input placeholder="@username or 0x address" autoCapitalize="none" autoCorrect="off" spellCheck="false"
          value={to} onChange={(e) => { setTo(e.target.value); setReview(false); }} />
        {person && <small className="good">✓ {person.username ? `@${person.username} · ` : ''}{short(person.address)}</small>}
        {fresh && found.error && <small className="bad">{found.error}</small>}
        {!fresh && to.trim() && <small>Looking up…</small>}
      </label>
      <AmountInput value={amount} onChange={setAmount} max={max} maxLabel="AvaPay balance" />
      <label className="field">
        <span>Note (optional, public on chain)</span>
        <input placeholder="Dinner, rent, tickets…" value={memo} onChange={(e) => setMemo(e.target.value)} />
        {memoTooLong && <small className="bad">Note is too long</small>}
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={!ready}>{sending ? 'Review payment' : 'Send request'}</button>
    </form>
  );
}

export function NewPotForm({ bank, onDone }) {
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [date, setDate] = useState('');
  const [wei, error] = check(target);
  const unlock = date ? Math.floor(new Date(date + 'T00:00:00').getTime() / 1000) : 0;
  const valid = name.trim() && byteLength(name.trim()) <= 30 && wei && unlock > Date.now() / 1000;
  const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString('en-CA');
  const submit = async (e) => {
    e.preventDefault();
    if (await bank.send('Create savings pot', 'createPot', [name.trim(), wei, unlock])) onDone();
  };
  return (
    <form onSubmit={submit}>
      <label className="field"><span>Pot name</span><input maxLength={30} placeholder="New laptop" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field"><span>Goal (AVAX)</span><input inputMode="decimal" placeholder="1.00" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
      <label className="field"><span>Unlock date</span><input type="date" min={tomorrow} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <p className="muted small">Money in this pot stays locked until you reach the goal or the date arrives. Nobody can override this, including you.</p>
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={!valid}>Create pot</button>
    </form>
  );
}

export function AddToPotForm({ pot, bank, onDone }) {
  const [amount, setAmount] = useState('');
  const [wei, error] = check(amount, bank.data.balance);
  const submit = async (e) => {
    e.preventDefault();
    if (await bank.send(`Save to ${pot.name}`, 'addToPot', [pot.id, wei])) onDone();
  };
  return (
    <form onSubmit={submit}>
      <AmountInput value={amount} onChange={setAmount} max={bank.data.balance} maxLabel="AvaPay balance" />
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={!wei}>Add to pot</button>
    </form>
  );
}
