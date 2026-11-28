import { useState } from 'react';
import { isAddress, getAddress } from 'ethers';
import { Wallet, ShieldCheck, AtSign, PiggyBank, Zap } from 'lucide-react';
import { saveContractAddress, FAUCET } from '../lib/config';

export const Logo = () => <div className="logo"><span>▲</span> AvaPay</div>;

const Shell = ({ children }) => <main className="onboard"><div className="onboard-card"><Logo />{children}</div></main>;

export function Connect({ wallet }) {
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  const deepLink = 'https://metamask.app.link/dapp/' + window.location.host + window.location.pathname + window.location.search;
  return (
    <Shell>
      <h1>Money that moves<br />at Avalanche speed.</h1>
      <p className="muted">Pay anyone by @username, request money and lock savings, all from your own wallet.</p>
      <ul className="features">
        <li><AtSign size={18} /> Send to @names, not long addresses</li>
        <li><Zap size={18} /> Payment requests and QR pay links</li>
        <li><PiggyBank size={18} /> Savings pots enforced by code</li>
        <li><ShieldCheck size={18} /> No admin can move your funds</li>
      </ul>
      {wallet.injected ? (
        <button className="btn primary" onClick={wallet.connect} disabled={wallet.busy}><Wallet size={18} /> {wallet.busy ? 'Check MetaMask…' : 'Connect MetaMask'}</button>
      ) : (
        <a className="btn primary" href={mobile ? deepLink : 'https://metamask.io/download/'} target={mobile ? undefined : '_blank'} rel="noreferrer">
          <Wallet size={18} /> {mobile ? 'Open in MetaMask app' : 'Install MetaMask'}
        </a>
      )}
      {wallet.error && <p className="error">{wallet.error}</p>}
      <small className="muted">Runs on Fuji testnet. Test AVAX has no real value.</small>
    </Shell>
  );
}

export function WrongNetwork({ wallet }) {
  return (
    <Shell>
      <h2>Switch to Avalanche Fuji</h2>
      <p className="muted">AvaPay runs on the Fuji testnet (chain ID 43113).</p>
      <button className="btn primary" onClick={wallet.switchNetwork}>Switch network</button>
      {wallet.error && <p className="error">{wallet.error}</p>}
    </Shell>
  );
}

export function Setup({ onSave }) {
  const [value, setValue] = useState('');
  const valid = isAddress(value.trim());
  return (
    <Shell>
      <h2>Connect your contract</h2>
      <p className="muted">Deploy AvaPay.sol from Remix, then paste the contract address here.</p>
      <form onSubmit={(e) => { e.preventDefault(); const a = getAddress(value.trim()); saveContractAddress(a); onSave(a); }}>
        <label className="field"><span>Contract address</span><input placeholder="0x…" spellCheck="false" value={value} onChange={(e) => setValue(e.target.value)} /></label>
        {value && !valid && <p className="error">That isn’t a valid address</p>}
        <button className="btn primary" disabled={!valid}>Continue</button>
      </form>
    </Shell>
  );
}

export function Register({ bank }) {
  const [name, setName] = useState('');
  const valid = /^[a-z0-9_]{3,20}$/.test(name);
  return (
    <Shell>
      <h2>Claim your @username</h2>
      <p className="muted">This is how people will pay you. It’s permanent and public.</p>
      <form onSubmit={(e) => { e.preventDefault(); bank.send(`Claim @${name}`, 'register', [name]); }}>
        <label className="field"><span>Username</span>
          <input autoCapitalize="none" autoCorrect="off" spellCheck="false" maxLength={20} placeholder="ahmed" value={name} onChange={(e) => setName(e.target.value.toLowerCase())} />
          <small>3–20 characters: a–z, 0–9, _</small>
        </label>
        <button className="btn primary" disabled={!valid}>Create account</button>
      </form>
      {bank.data.walletBalance === 0n && <a className="link" href={FAUCET} target="_blank" rel="noreferrer">You need test AVAX for gas. Open the faucet</a>}
    </Shell>
  );
}

export function Loading({ error, retry, onReset, onLogout }) {
  return (
    <Shell>
      {error ? (<>
        <h2>Couldn’t load your account</h2><p className="error">{error}</p>
        <button className="btn primary" onClick={retry}>Try again</button>
        {onReset && <button className="btn ghost" onClick={onReset}>Change contract address</button>}
        <button className="btn ghost" onClick={onLogout}>Log out</button>
      </>) : <p className="muted pulse">Loading your account…</p>}
    </Shell>
  );
}
