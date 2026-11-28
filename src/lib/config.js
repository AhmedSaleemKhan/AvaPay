import { isAddress } from 'ethers';

export const FUJI = {
  chainId: 43113,
  chainIdHex: '0xa869',
  chainName: 'Avalanche Fuji C-Chain',
  nativeCurrency: { name: 'AVAX', symbol: 'AVAX', decimals: 18 },
  rpcUrls: ['https://api.avax-test.network/ext/bc/C/rpc'],
  blockExplorerUrls: ['https://testnet.snowtrace.io'],
};

export const FAUCET = 'https://build.avax.network/console/primary-network/faucet';
export const txUrl = (hash) => `${FUJI.blockExplorerUrls[0]}/tx/${hash}`;
export const addressUrl = (a) => `${FUJI.blockExplorerUrls[0]}/address/${a}`;

const KEY = 'avapay.contract';
export const ENV_ADDRESS = (import.meta.env.VITE_CONTRACT_ADDRESS || '').trim();

export function loadContractAddress() {
  if (isAddress(ENV_ADDRESS)) return ENV_ADDRESS;
  try {
    const saved = localStorage.getItem(KEY);
    return saved && isAddress(saved) ? saved : '';
  } catch { return ''; }
}

export function saveContractAddress(a) {
  try { a ? localStorage.setItem(KEY, a) : localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}
