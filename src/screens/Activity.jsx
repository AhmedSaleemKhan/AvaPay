import { useState } from 'react';
import { Download } from 'lucide-react';
import { formatEther } from 'ethers';
import { History, describe } from '../components/Lists';

function exportCsv(items, data) {
  // Quote every cell and neutralise spreadsheet formulas hidden in notes.
  const cell = (v) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = items.map((h) => {
    const d = describe(h, data);
    return [new Date(h.time * 1000).toISOString(), d.title, (d.sign < 0 ? '-' : '') + formatEther(h.amount), d.note || '', h.from, h.to]
      .map((v, i) => (i === 2 ? `"${v}"` : cell(v))).join(',');
  });
  const blob = new Blob([['date,description,amount_avax,note,from,to', ...rows].join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: 'avapay-statement.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Activity({ bank }) {
  const { data } = bank;
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const items = data.history.filter((h) => {
    const d = describe(h, data);
    if (filter === 'in' && (d.sign < 0 || d.internal)) return false;
    if (filter === 'out' && (d.sign > 0 || d.internal)) return false;
    if (filter === 'pots' && !d.internal) return false;
    return `${d.title} ${d.note || ''}`.toLowerCase().includes(q.toLowerCase());
  });
  return (
    <section className="card page">
      <div className="card-head"><h3>Transactions ({data.historyCount})</h3>
        <button className="btn ghost sm" disabled={!items.length} onClick={() => exportCsv(items, data)}><Download size={14} /> CSV</button>
      </div>
      <input className="search" placeholder="Search name or note" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="tabs">
        {[['all', 'All'], ['in', 'Money in'], ['out', 'Money out'], ['pots', 'Pots']].map(([k, l]) => (
          <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      <History items={items} data={data} />
      {data.history.length < data.historyCount && <button className="btn ghost" onClick={bank.loadMore}>Load older</button>}
    </section>
  );
}
