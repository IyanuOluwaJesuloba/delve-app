import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { WalletConnection } from './components/WalletConnection';
import { ProfileCreation } from './components/ProfileCreation';
import { MessagingInterface } from './components/MessagingInterface';
import { User } from './types';

type AppState = 'connecting' | 'creating-profile' | 'messaging';

function App() {
  const [appState, setAppState] = useState<AppState>('connecting');
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Check if user profile exists in localStorage
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      const profile = JSON.parse(savedProfile);
      setUser(profile);
      setWalletAddress(profile.address);
      setAppState('messaging');
    }
  }, []);

  const handleWalletConnect = (address: string) => {
    setWalletAddress(address);
    
    // Check if profile exists for this address
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      const profile = JSON.parse(savedProfile);
      if (profile.address === address) {
        setUser(profile);
        setAppState('messaging');
        return;
      }
    }
    
    setAppState('creating-profile');
  };

  const handleProfileCreated = () => {
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      const profile = JSON.parse(savedProfile);
      setUser(profile);
    }
    setAppState('messaging');
  };

  const handleLogout = () => {
    localStorage.removeItem('userProfile');
    setUser(null);
    setWalletAddress('');
    setAppState('connecting');
    // Force a full page reload to reset the app state completely
    window.location.href = '/';
  };

  return (
    <Router>
      <Routes>
        {!walletAddress ? (
          <Route path="/*" element={<WalletConnection onConnect={handleWalletConnect} />} />
        ) : appState === 'creating-profile' || !user ? (
          <Route 
            path="/*" 
            element={
              <ProfileCreation 
                walletAddress={walletAddress} 
                onProfileCreated={handleProfileCreated} 
              />
            } 
          />
        ) : (
          <Route 
            path="/*" 
            element={
              <MessagingInterface 
                user={user} 
                onLogout={handleLogout} 
              />
            } 
          />
        )}
      </Routes>
    </Router>
  );
}

export default App;