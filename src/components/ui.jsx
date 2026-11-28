import { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle, Loader2, ExternalLink, Copy, Check } from 'lucide-react';
import { txUrl } from '../lib/config';

export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
        {children}
      </div>
    </div>
  );
}

export function TxStatus({ tx, onClose }) {
  if (!tx) return null;
  const busy = tx.state === 'wallet' || tx.state === 'pending';
  return (
    <div className="overlay top">
      <div className="sheet status" role="alertdialog" aria-live="assertive">
        {busy && <Loader2 className="spin" size={48} />}
        {tx.state === 'done' && <CheckCircle2 className="good" size={52} />}
        {tx.state === 'error' && <AlertCircle className="bad" size={52} />}
        <h2>{tx.label}</h2>
        <p className="muted">
          {tx.state === 'wallet' && 'Confirm the transaction in MetaMask'}
          {tx.state === 'pending' && 'Sent. Waiting for Avalanche to confirm…'}
          {tx.state === 'done' && 'Confirmed on Avalanche Fuji'}
          {tx.state === 'error' && tx.message}
        </p>
        {tx.hash && <a className="link" href={txUrl(tx.hash)} target="_blank" rel="noreferrer">View on Snowtrace <ExternalLink size={14} /></a>}
        {!busy && <button className="btn primary" onClick={onClose}>Done</button>}
      </div>
    </div>
  );
}

export function CopyButton({ text, label }) {
  const [state, setState] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('ok'); }
    catch { setState('fail'); }
    setTimeout(() => setState(''), 1500);
  };
  return (
    <button className="btn ghost" onClick={copy}>
      {state === 'ok' ? <Check size={16} /> : <Copy size={16} />}
      {state === 'ok' ? 'Copied' : state === 'fail' ? 'Copy failed' : label}
    </button>
  );
}

export const Empty = ({ icon: Icon, children }) => (
  <div className="empty"><Icon size={28} /><p>{children}</p></div>
);
