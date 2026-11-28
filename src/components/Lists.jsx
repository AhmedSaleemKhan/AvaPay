import { ArrowDownLeft, ArrowUpRight, Plus, Landmark, PiggyBank, Receipt, HandCoins } from 'lucide-react';
import { avax, short, when } from '../lib/format';
import { Empty } from './ui';

export const personLabel = (data, a) => (data.labels[a] ? '@' + data.labels[a] : short(a));

export function describe(h, data) {
  switch (h.type) {
    case 0: return { title: 'Deposit', sign: 1, icon: Plus };
    case 1: return { title: 'Withdrawal', sign: -1, icon: Landmark };
    case 3: return { title: `Saved to ${h.memo}`, sign: -1, icon: PiggyBank, internal: true };
    case 4: return { title: `Released from ${h.memo}`, sign: 1, icon: PiggyBank, internal: true };
    default: return h.from === data.owner
      ? { title: `To ${personLabel(data, h.to)}`, sign: -1, icon: ArrowUpRight, note: h.memo }
      : { title: `From ${personLabel(data, h.from)}`, sign: 1, icon: ArrowDownLeft, note: h.memo };
  }
}

export function History({ items, data }) {
  if (!items.length) return <Empty icon={Receipt}>No transactions yet</Empty>;
  return (
    <ul className="list">
      {items.map((h, i) => {
        const d = describe(h, data);
        return (
          <li key={`${h.time}-${i}`}>
            <span className={'avatar ' + (d.sign > 0 ? 'in' : 'out')}><d.icon size={18} /></span>
            <div className="grow"><b>{d.title}</b><small>{when(h.time)}{d.note ? ` · ${d.note}` : ''}</small></div>
            <span className={'money ' + (d.sign > 0 ? 'good' : '')}>{d.sign > 0 ? '+' : '−'}{avax(h.amount)}</span>
          </li>
        );
      })}
    </ul>
  );
}

const STATUS = ['Pending', 'Paid', 'Declined', 'Cancelled'];

export function Requests({ items, bank }) {
  const { data, send } = bank;
  if (!items.length) return <Empty icon={HandCoins}>No payment requests</Empty>;
  return (
    <ul className="list">
      {items.map((r) => {
        const incoming = r.payer === data.owner;
        const other = personLabel(data, incoming ? r.requester : r.payer);
        const short_ = data.balance < r.amount;
        return (
          <li key={r.id} className="wrap">
            <span className="avatar"><HandCoins size={18} /></span>
            <div className="grow">
              <b>{incoming ? `${other} asks you` : `You asked ${other}`}</b>
              <small>{when(r.time)}{r.note ? ` · ${r.note}` : ''}</small>
            </div>
            <span className="money">{avax(r.amount)}</span>
            {r.status === 0 ? (
              <div className="actions">
                {incoming && (
                  <button className="btn primary sm" disabled={short_} onClick={() => send(`Pay ${other} ${avax(r.amount, 18)} AVAX`, 'payRequest', [r.id])}>
                    {short_ ? 'Deposit to pay' : 'Pay now'}
                  </button>
                )}
                <button className="btn ghost sm" onClick={() => send(incoming ? 'Decline request' : 'Cancel request', 'closeRequest', [r.id])}>
                  {incoming ? 'Decline' : 'Cancel'}
                </button>
              </div>
            ) : <span className={'tag s' + r.status}>{STATUS[r.status]}</span>}
          </li>
        );
      })}
    </ul>
  );
}
