import { Plus, PiggyBank, Lock, Unlock } from 'lucide-react';
import { avax } from '../lib/format';
import { Empty } from '../components/ui';

export default function Pots({ bank, open }) {
  const all = bank.data.pots;
  const pots = all.filter((p) => !p.closed);
  return (
    <div className="page">
      <div className="card-head"><h3>Savings pots</h3>
        <button className="btn primary sm" disabled={all.length >= 20} onClick={() => open('newpot')}><Plus size={14} /> New pot</button>
      </div>
      {!pots.length && <section className="card"><Empty icon={PiggyBank}>Lock money away for a goal. Create your first pot.</Empty></section>}
      <div className="pots">
        {pots.map((p) => {
          const pct = Math.min(100, Number((p.saved * 100n) / p.target));
          const unlocked = p.saved >= p.target || Date.now() / 1000 >= p.unlockTime;
          return (
            <section className="card pot" key={p.id}>
              <div className="card-head"><h3>{p.name}</h3>
                <span className={'tag ' + (unlocked ? 's1' : '')}>{unlocked ? <Unlock size={12} /> : <Lock size={12} />}{unlocked ? 'Unlocked' : 'Locked'}</span>
              </div>
              <p className="pot-amount">{avax(p.saved)} <small>/ {avax(p.target)} AVAX</small></p>
              <div className="progress"><span style={{ width: pct + '%' }} /></div>
              <small className="muted">{pct}% · unlocks {new Date(p.unlockTime * 1000).toLocaleDateString()}</small>
              <div className="actions">
                <button className="btn primary sm" onClick={() => open('addpot', { pot: p })}>Add money</button>
                <button className="btn ghost sm" disabled={!unlocked} onClick={() => bank.send(`Close pot ${p.name}`, 'breakPot', [p.id])}>
                  {p.saved > 0n ? 'Release funds' : 'Close pot'}
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
