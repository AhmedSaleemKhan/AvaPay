import { useState } from 'react';
import { Eye, EyeOff, Plus, Send, HandCoins, Landmark } from 'lucide-react';
import { avax } from '../lib/format';
import { History, Requests, describe } from '../components/Lists';

function WeekChart({ data }) {
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i));
    return { key: d.toDateString(), label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), in: 0, out: 0 };
  });
  for (const h of data.history) {
    const d = describe(h, data);
    const day = days.find((x) => x.key === new Date(h.time * 1000).toDateString());
    if (day && !d.internal) day[d.sign > 0 ? 'in' : 'out'] += Number(h.amount) / 1e18;
  }
  const max = Math.max(...days.flatMap((d) => [d.in, d.out]), 0.000001);
  const total = (k) => days.reduce((s, d) => s + d[k], 0).toLocaleString('en-US', { maximumFractionDigits: 4 });
  const partial = data.historyCount > data.history.length;
  return (
    <section className="card">
      <div className="card-head"><h3>Last 7 days</h3><small><i className="dot in" />In {total('in')} <i className="dot out" />Out {total('out')}</small></div>
      <div className="chart">
        {days.map((d) => (
          <div key={d.key} title={`In ${d.in.toFixed(4)} · Out ${d.out.toFixed(4)} AVAX`}>
            <div className="bars">
              <span className="in" style={{ height: `${(d.in / max) * 100}%` }} />
              <span className="out" style={{ height: `${(d.out / max) * 100}%` }} />
            </div>
            <small>{d.label}</small>
          </div>
        ))}
      </div>
      {partial && <small className="muted">Based on your latest {data.history.length} transactions</small>}
    </section>
  );
}

export default function Home({ bank, open, go }) {
  const { data } = bank;
  const [hidden, setHidden] = useState(false);
  const saved = data.pots.reduce((s, p) => s + p.saved, 0n);
  const pending = data.requests.filter((r) => r.status === 0 && r.payer === data.owner);
  const show = (v) => (hidden ? '••••' : avax(v));
  return (
    <div className="grid">
      <div className="col">
        <section className="balance">
          <div className="row"><span>Available balance</span>
            <button className="icon-btn" onClick={() => setHidden(!hidden)} aria-label="Show or hide balance">{hidden ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          <h1>{show(data.balance)} <small>AVAX</small></h1>
          <div className="row sub"><span>In pots <b>{show(saved)}</b></span><span>MetaMask <b>{show(data.walletBalance)}</b></span></div>
        </section>
        <div className="quick">
          {[['deposit', 'Deposit', Plus], ['send', 'Send', Send], ['request', 'Request', HandCoins], ['withdraw', 'Withdraw', Landmark]].map(([k, label, Icon]) => (
            <button key={k} onClick={() => open(k)}><span><Icon size={22} /></span>{label}</button>
          ))}
        </div>
        <WeekChart data={data} />
      </div>
      <div className="col">
        {pending.length > 0 && <section className="card highlight"><div className="card-head"><h3>Waiting for you</h3></div><Requests items={pending.slice(0, 3)} bank={bank} /></section>}
        <section className="card">
          <div className="card-head"><h3>Recent activity</h3><button className="link" onClick={() => go('activity')}>See all</button></div>
          <History items={data.history.slice(0, 6)} data={data} />
        </section>
      </div>
    </div>
  );
}
