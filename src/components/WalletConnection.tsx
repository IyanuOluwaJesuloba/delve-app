import React from 'react';
import { Wallet, Loader2, Shield, Sparkles, Lock } from 'lucide-react';
import { useWallet } from '../hooks/useWallet';

interface WalletConnectionProps {
  onConnect: (address: string) => void;
}

export const WalletConnection: React.FC<WalletConnectionProps> = ({ onConnect }) => {
  const { wallet, isLoading, connectWallet, disconnectWallet } = useWallet();

  const handleConnect = async (isSwitching: boolean = false) => {
    if (isSwitching) {
      // Reset wallet state when switching wallets
      disconnectWallet();
      // After disconnecting, wait a bit before showing the connect wallet UI again
      await new Promise(resolve => setTimeout(resolve, 300));
      // Now connect the new wallet
      const connected = await connectWallet();
      if (connected) {
        // Only call onConnect for the initial connection, not when switching wallets
        setTimeout(async () => {
          try {
            const accounts = await window.ethereum?.request({ method: 'eth_accounts' }) as string[] | undefined;
            const addr = accounts?.[0] || wallet.address!;
            onConnect(addr);
          } catch {
            onConnect(wallet.address!);
          }
        }, 1000);
      }
    } else {
      // Initial connection
      const connected = await connectWallet();
      if (connected) {
        setTimeout(async () => {
          try {
            const accounts = await window.ethereum?.request({ method: 'eth_accounts' }) as string[] | undefined;
            const addr = accounts?.[0] || wallet.address!;
            onConnect(addr);
          } catch {
            onConnect(wallet.address!);
          }
        }, 1000);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-60 h-60 bg-indigo-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse animation-delay-4000"></div>
      </div> 
      
      <div className="max-w-md w-full">
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl shadow-2xl p-8 border border-white/10 relative overflow-hidden">
          {/* Glassmorphism overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-3xl"></div>
          
          <div className="relative z-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 rounded-2xl mb-6 shadow-lg transform hover:scale-105 transition-transform duration-300">
              <div className="relative">
                <Shield className="w-10 h-10 text-white" />
                <Sparkles className="w-4 h-4 text-yellow-300 absolute -top-1 -right-1 animate-pulse" />
              </div>
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent mb-3">
              Delve
            </h1>
            <p className="text-white/80 text-3xl">Delve</p>
            <p className="text-purple-200/80 text-lg">Connect your wallet to enter the decentralized future</p>
          </div>

          {!wallet.isConnected ? (
            <button
              onClick={() => handleConnect()}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 hover:from-purple-600 hover:via-pink-600 hover:to-blue-600 text-white font-semibold py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-105 hover:shadow-2xl disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center space-x-3 relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative z-10 flex items-center space-x-3">
              {isLoading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-lg">Connecting...</span>
                </>
              ) : (
                <>
                  <Wallet className="w-6 h-6" />
                  <span className="text-lg">Connect Wallet</span>
                  <Lock className="w-4 h-4 opacity-70" />
                </>
              )}
              </div>
            </button>
          ) : (
            <div className="space-y-4">
              <div className="bg-emerald-500/20 border border-emerald-400/30 rounded-2xl p-6 backdrop-blur-sm">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse"></div>
                  <p className="text-emerald-300 font-semibold">Wallet Connected</p>
                </div>
                <p className="text-white/90 font-mono text-sm bg-black/20 rounded-lg px-3 py-2 mb-4">
                  {wallet.address?.slice(0, 6)}...{wallet.address?.slice(-4)}
                </p>
                <div className="space-y-3">
                  <button
                    onClick={() => handleConnect(true)}
                    className="w-full bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 font-medium py-2 px-4 rounded-xl transition-all duration-300 border border-blue-500/30 hover:border-blue-400/50"
                  >
                    Connect Different Wallet
                  </button>
                  <button
                    onClick={disconnectWallet}
                    className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-300 font-medium py-2 px-4 rounded-xl transition-all duration-300 border border-red-500/30 hover:border-red-400/50"
                  >
                    Disconnect Wallet
                  </button>
                </div>
              </div>
              <div className="text-center">
                <div className="relative mx-auto w-12 h-12 mb-4">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-400/30 border-t-purple-400"></div>
                  <div className="absolute inset-0 animate-ping rounded-full h-12 w-12 border-2 border-purple-400/20"></div>
                </div>
                <p className="text-purple-200/80 text-lg">Entering Web3...</p>
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-white/10">
            <p className="text-purple-200/60 text-sm text-center">
              Supported wallets: MetaMask, WalletConnect, Coinbase Wallet
            </p>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
};