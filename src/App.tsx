import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { WalletConnection } from './components/WalletConnection';
import { ProfileCreation } from './components/ProfileCreation';
import { MessagingInterface } from './components/MessagingInterface';
import { User } from './types';
import { SmartContractService } from './utils/smartContract';

type AppState = 'connecting' | 'creating-profile' | 'messaging';

function App() {
  const [appState, setAppState] = useState<AppState>('connecting');
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user profile exists in localStorage
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      const profile = JSON.parse(savedProfile);
      setUser(profile);
      setWalletAddress(profile.address);
      setAppState('messaging');
      navigate('/chat', { replace: true });
    }
  }, [navigate]);

  const handleWalletConnect = async (address: string) => {
    setWalletAddress(address);

    // Helper to normalize IPFS to HTTP gateway
    const ipfsToHttp = (hash?: string) => {
      if (!hash) return undefined;
      if (hash.startsWith('http')) return hash;
      const cleaned = hash.replace(/^ipfs:\/\//, '');
      return `https://ipfs.io/ipfs/${cleaned}`;
    };

    try {
      const contract = new SmartContractService();
      const exists = await contract.isUserRegistered(address);
      if (exists) {
        const onChain = await contract.getUser(address);
        // Build a user object and persist to localStorage for consistency with the rest of the app
        const userProfile = {
          address,
          username: onChain?.username || '',
          profilePicture: ipfsToHttp(onChain?.profileHash) || '',
          ensName: onChain?.ensName || '',
        };
        localStorage.setItem('userProfile', JSON.stringify(userProfile));
        // Update state and route to chat
        setUser(userProfile as unknown as User);
        setAppState('messaging');
        navigate('/chat', { replace: true });
        return;
      }
    } catch {
      // If on-chain check fails, we fallback to localStorage below
      console.warn('On-chain user check failed, falling back to local storage if available');
    }

    // Fallback: Check if profile exists locally for this address
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      const profile = JSON.parse(savedProfile);
      if (profile.address === address) {
        setUser(profile);
        setAppState('messaging');
        navigate('/chat', { replace: true });
        return;
      }
    }

    // Not registered yet: clear any previous user and go to profile creation
    setUser(null);
    setAppState('creating-profile');
    navigate('/create-profile', { replace: true });
  };

  const handleProfileCreated = () => {
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      const profile = JSON.parse(savedProfile);
      setUser(profile);
    }
    setAppState('messaging');
    navigate('/chat', { replace: true });
  };

  const handleLogout = () => {
    localStorage.removeItem('userProfile');
    setUser(null);
    setWalletAddress('');
    setAppState('connecting');
    navigate('/', { replace: true });
  };

  return (
    <Routes>
      <Route path="/" element={<WalletConnection onConnect={handleWalletConnect} />} />
      <Route 
        path="/create-profile" 
        element={
          walletAddress ? (
            <ProfileCreation 
              walletAddress={walletAddress} 
              onProfileCreated={handleProfileCreated} 
            />
          ) : (
            <Navigate to="/" replace />
          )
        } 
      />
      <Route 
        path="/chat" 
        element={
          user ? (
            <MessagingInterface 
              key={user.address}
              user={user} 
              onLogout={handleLogout} 
            />
          ) : (
            <Navigate to="/" replace />
          )
        } 
      />
      <Route path="*" element={<Navigate to={walletAddress ? (appState === 'messaging' && user ? '/chat' : '/create-profile') : '/'} replace />} />
    </Routes>
  );
}

export default App;