import { useState, useEffect } from 'react';
import { ethers, BrowserProvider } from 'ethers';
import { WalletConnection } from '../types';

export const useWallet = () => {
  const [wallet, setWallet] = useState<WalletConnection>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });
  const [isLoading, setIsLoading] = useState(false);

  const checkConnection = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = (await window.ethereum.request({ method: 'eth_accounts' })) as string[] | null;
        if (accounts && accounts.length > 0) {
          const provider = new BrowserProvider(window.ethereum);
          const signer = await provider.getSigner();
          const address = await signer.getAddress();
          const balance = await provider.getBalance(address);
          const network = await provider.getNetwork();

          setWallet({
            isConnected: true,
            address,
            chainId: Number(network.chainId),
            balance: ethers.formatEther(balance),
          });
        }
      } catch (error) {
        console.error('Error checking wallet connection:', error);
      }
    }
  };

  const connectWallet = async () => {
    if (typeof window.ethereum === 'undefined') {
      alert('Please install MetaMask or another Web3 wallet');
      return;
    }

    setIsLoading(true);
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      await checkConnection();
    } catch (error) {
      console.error('Error connecting wallet:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const disconnectWallet = () => {
    setWallet({
      isConnected: false,
      address: null,
      chainId: null,
      balance: null,
    });
  };

  useEffect(() => {
    checkConnection();

    if (window.ethereum) {
      window.ethereum.on('accountsChanged', checkConnection);
      window.ethereum.on('chainChanged', checkConnection);
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', checkConnection);
        window.ethereum.removeListener('chainChanged', checkConnection);
      }
    };
  }, []);

  return {
    wallet,
    isLoading,
    connectWallet,
    disconnectWallet,
  };
};