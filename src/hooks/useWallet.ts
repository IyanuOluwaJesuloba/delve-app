import { useState, useEffect, useCallback } from 'react';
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

  const checkConnection = useCallback(async () => {
    if (!window.ethereum) {
      console.log('No ethereum provider found');
      return;
    }

    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.listAccounts();
      
      if (accounts && accounts.length > 0) {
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
      } else {
        setWallet({
          isConnected: false,
          address: null,
          chainId: null,
          balance: null,
        });
      }
    } catch (error) {
      console.error('Error checking wallet connection:', error);
    }
  }, []);

  const connectWallet = useCallback(async (): Promise<boolean> => {
    if (!window.ethereum) {
      // Open MetaMask download page in a new tab
      window.open('https://metamask.io/download.html', '_blank');
      return false;
    }

    setIsLoading(true);
    try {
      // Clear any existing accounts first to force account selection
      await window.ethereum?.request({ 
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }]
      });
      
      // Now request accounts
      const accounts = await window.ethereum?.request({ 
        method: 'eth_requestAccounts' 
      }) as string[] | undefined;
      
      if (accounts?.[0]) {
        await checkConnection();
        return true;
      } else {
        console.log('No accounts found');
        return false;
      }
    } catch (error: unknown) {
      console.error('Error connecting wallet:', error);
      if ((error as { code?: number })?.code === 4001) {
        // User rejected the request
        console.log('Please connect to MetaMask.');
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [checkConnection]);

  const disconnectWallet = () => {
    setWallet({
      isConnected: false,
      address: null,
      chainId: null,
      balance: null,
    });
  };

  useEffect(() => {
    // Check if MetaMask is installed
    if (window.ethereum) {
      checkConnection();
      
      // Set up event listeners
      window.ethereum.on('accountsChanged', checkConnection);
      window.ethereum.on('chainChanged', () => window.location.reload());
      
      // Clean up
      return () => {
        window.ethereum?.removeListener('accountsChanged', checkConnection);
        window.ethereum?.removeListener('chainChanged', () => window.location.reload());
      };
    }
  }, [checkConnection]);

  return {
    wallet,
    isLoading,
    connectWallet,
    disconnectWallet,
  };
};