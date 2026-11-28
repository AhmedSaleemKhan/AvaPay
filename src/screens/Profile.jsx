import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { LogOut, ExternalLink, Droplets } from 'lucide-react';
import { addressUrl, FAUCET, ENV_ADDRESS, saveContractAddress } from '../lib/config';
import { CopyButton } from '../components/ui';

export default function Profile({ bank, wallet, contract, resetContract }) {
  const { data } = bank;
  const [amount, setAmount] = useState('');
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('pay', data.username);
  if (/^\d+(\.\d{1,18})?$/.test(amount) && Number(amount) > 0) url.searchParams.set('amount', amount);
  return (
    <div className="grid">
      <section className="card qr">
        <h3>Get paid</h3>
        <div className="qr-box"><QRCodeSVG value={url.toString()} size={180} /></div>
        <h2>@{data.username}</h2>
        <label className="field"><span>Request a set amount (optional)</span>
          <input inputMode="decimal" placeholder="Any amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <div className="actions center"><CopyButton text={url.toString()} label="Copy pay link" /><CopyButton text={wallet.account} label="Copy address" /></div>
      </section>
      <section className="card">
        <h3>Account</h3>
        <p className="muted small">Wallet</p><code>{wallet.account}</code>
        <p className="muted small">Smart contract</p><code>{contract}</code>
        <a className="row-link" href={addressUrl(contract)} target="_blank" rel="noreferrer"><ExternalLink size={16} /> View contract on Snowtrace</a>
        <a className="row-link" href={FAUCET} target="_blank" rel="noreferrer"><Droplets size={16} /> Get test AVAX from the faucet</a>
        {!ENV_ADDRESS && <button className="btn ghost" onClick={() => { saveContractAddress(''); resetContract(); }}>Change contract address</button>}
        <button className="btn ghost" onClick={wallet.disconnect}><LogOut size={16} /> Log out</button>
      </section>
    </div>
  );
}
