import { useCallback, useEffect, useState } from 'react';
import { getAddress } from 'ethers';
import { FUJI } from './config';
import { friendlyError } from './format';

/** Finds MetaMask via EIP-6963, so other wallet extensions don't hijack the button. */
function useInjected() {
  const [provider, setProvider] = useState(null);
  useEffect(() => {
    let found = false;
    const onAnnounce = (e) => {
      if (e.detail?.info?.rdns === 'io.metamask') { found = true; setProvider(() => e.detail.provider); }
    };
    window.addEventListener('eip6963:announceProvider', onAnnounce);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    const t = setTimeout(() => { if (!found && window.ethereum) setProvider(() => window.ethereum); }, 300);
    return () => { clearTimeout(t); window.removeEventListener('eip6963:announceProvider', onAnnounce); };
  }, []);
  return provider;
}

export function useWallet() {
  const injected = useInjected();
  const [account, setAccount] = useState('');
  const [chainId, setChainId] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!injected) return;
    const onAccounts = (list) => setAccount(list[0] ? getAddress(list[0]) : '');
    const onChain = (id) => setChainId(Number(id));
    injected.request({ method: 'eth_chainId' }).then(onChain).catch(() => {});
    let loggedOut = false;
    try { loggedOut = sessionStorage.getItem('avapay.logout') === '1'; } catch { /* ignore */ }
    if (!loggedOut) injected.request({ method: 'eth_accounts' }).then(onAccounts).catch(() => {});
    injected.on?.('accountsChanged', onAccounts);
    injected.on?.('chainChanged', onChain);
    return () => {
      injected.removeListener?.('accountsChanged', onAccounts);
      injected.removeListener?.('chainChanged', onChain);
    };
  }, [injected]);

  const switchNetwork = useCallback(async () => {
    setError('');
    try {
      await injected.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: FUJI.chainIdHex }] });
    } catch (e) {
      if (e?.code === 4902 || e?.data?.originalError?.code === 4902) {
        const { chainIdHex, chainId: _, ...rest } = FUJI;
        try {
          await injected.request({ method: 'wallet_addEthereumChain', params: [{ chainId: chainIdHex, ...rest }] });
        } catch (err) { setError(friendlyError(err)); }
      } else setError(friendlyError(e));
    }
  }, [injected]);

  const connect = useCallback(async () => {
    if (!injected) return;
    setBusy(true); setError('');
    try {
      const list = await injected.request({ method: 'eth_requestAccounts' });
      try { sessionStorage.removeItem('avapay.logout'); } catch { /* ignore */ }
      setAccount(getAddress(list[0]));
      const id = Number(await injected.request({ method: 'eth_chainId' }));
      setChainId(id);
      if (id !== FUJI.chainId) await switchNetwork();
    } catch (e) { setError(friendlyError(e)); }
    setBusy(false);
  }, [injected, switchNetwork]);

  const disconnect = useCallback(() => {
    try { sessionStorage.setItem('avapay.logout', '1'); } catch { /* ignore */ }
    setAccount('');
  }, []);

  return { injected, account, chainId, error, busy, connect, disconnect, switchNetwork, onFuji: chainId === FUJI.chainId };
}
