import { useCallback, useEffect, useState } from 'react';
import { Home as HomeIcon, Receipt, PiggyBank, HandCoins, User, Send } from 'lucide-react';
import { useWallet } from './lib/useWallet';
import { useBank } from './lib/useBank';
import { loadContractAddress, saveContractAddress, ENV_ADDRESS } from './lib/config';
import { short } from './lib/format';
import { Connect, WrongNetwork, Setup, Register, Loading, Logo } from './screens/Onboarding';
import Home from './screens/Home';
import Activity from './screens/Activity';
import Pots from './screens/Pots';
import Profile from './screens/Profile';
import { Sheet, TxStatus } from './components/ui';
import { Requests } from './components/Lists';
import { CashForm, PersonForm, NewPotForm, AddToPotForm } from './components/Forms';

const NAV = [['home', 'Home', HomeIcon], ['activity', 'Activity', Receipt], ['pots', 'Pots', PiggyBank], ['requests', 'Requests', HandCoins], ['profile', 'Profile', User]];
const TITLES = { deposit: 'Deposit', withdraw: 'Withdraw', send: 'Send money', request: 'Request money', newpot: 'New savings pot', addpot: 'Add to pot' };

/** Reads a ?pay=username&amount=1 link. It only pre-fills the form; the user still reviews and signs. */
function readPayLink() {
  const q = new URLSearchParams(window.location.search);
  const to = q.get('pay');
  if (!to || !/^[a-z0-9_]{3,20}$/.test(to)) return null;
  const amount = q.get('amount') || '';
  return { to: '@' + to, amount: /^\d+(\.\d{1,18})?$/.test(amount) ? amount : '' };
}

export default function App() {
  const wallet = useWallet();
  const [contract, setContract] = useState(loadContractAddress);
  const bank = useBank(wallet, contract);
  const [tab, setTab] = useState('home');
  const [sheet, setSheet] = useState(null);
  const [payLink, setPayLink] = useState(readPayLink);
  const close = useCallback(() => setSheet(null), []);
  const open = (kind, extra = {}) => setSheet({ kind, ...extra });

  useEffect(() => { setSheet(null); setTab('home'); }, [wallet.account]);

  useEffect(() => {
    if (payLink && bank.data?.username) {
      setSheet({ kind: 'send', preset: payLink });
      setPayLink(null);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [payLink, bank.data?.username]);

  const resetContract = () => { saveContractAddress(''); setContract(''); };
  const status = <TxStatus tx={bank.tx} onClose={bank.clearTx} />;

  if (!wallet.account) return <Connect wallet={wallet} />;
  if (!wallet.onFuji) return <WrongNetwork wallet={wallet} />;
  if (!contract) return <Setup onSave={setContract} />;
  if (!bank.data) return <Loading error={bank.loadError} retry={bank.refresh} onReset={ENV_ADDRESS ? null : resetContract} onLogout={wallet.disconnect} />;
  if (!bank.data.username) return <><Register bank={bank} />{status}</>;

  const { data } = bank;
  const incoming = data.requests.filter((r) => r.status === 0 && r.payer === data.owner).length;
  const done = close;

  return (
    <div className="app">
      <nav className="nav">
        <div className="brand"><Logo /></div>
        {NAV.map(([k, label, Icon]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            <span className="nav-icon"><Icon size={20} />{k === 'requests' && incoming > 0 && <i className="badge">{incoming}</i>}</span>{label}
          </button>
        ))}
      </nav>
      <main className="content">
        <header className="top">
          <div><small className="muted">Welcome back</small><h2>@{data.username}</h2></div>
          <span className="net"><i />Fuji · {short(wallet.account)}</span>
        </header>
        {bank.loadError && <p className="error">Couldn’t refresh: {bank.loadError}</p>}
        {tab === 'home' && <Home bank={bank} open={open} go={setTab} />}
        {tab === 'activity' && <Activity bank={bank} />}
        {tab === 'pots' && <Pots bank={bank} open={open} />}
        {tab === 'requests' && (
          <section className="card page">
            <div className="card-head"><h3>Payment requests</h3><button className="btn primary sm" onClick={() => open('request')}><Send size={14} /> New request</button></div>
            <Requests items={data.requests} bank={bank} />
            {data.requests.length === 50 && <small className="muted">Showing the latest 50</small>}
          </section>
        )}
        {tab === 'profile' && <Profile bank={bank} wallet={wallet} contract={contract} resetContract={resetContract} />}
      </main>
      {sheet && (
        <Sheet title={TITLES[sheet.kind]} onClose={close}>
          {(sheet.kind === 'deposit' || sheet.kind === 'withdraw') && <CashForm key={sheet.kind} kind={sheet.kind} bank={bank} onDone={done} />}
          {(sheet.kind === 'send' || sheet.kind === 'request') && <PersonForm key={sheet.kind} mode={sheet.kind} bank={bank} account={wallet.account} preset={sheet.preset} onDone={done} />}
          {sheet.kind === 'newpot' && <NewPotForm bank={bank} onDone={done} />}
          {sheet.kind === 'addpot' && <AddToPotForm pot={sheet.pot} bank={bank} onDone={done} />}
        </Sheet>
      )}
      {status}
    </div>
  );
}
