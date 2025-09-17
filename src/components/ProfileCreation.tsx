import React, { useState, useEffect } from 'react';
import { Upload, User, Loader2, CheckCircle, AlertCircle, Camera, Sparkles, Zap } from 'lucide-react';
import { uploadToIPFS } from '../utils/ipfs';
import { SmartContractService } from '../utils/smartContract';
import { useNavigate } from 'react-router-dom';

interface ProfileCreationProps {
  walletAddress?: string;
  onProfileCreated: () => void;
}

export const ProfileCreation: React.FC<ProfileCreationProps> = ({ 
  walletAddress = '', 
  onProfileCreated 
}) => {
  const navigate = useNavigate();
  
  // Redirect if no wallet address is provided
  // Reset form when wallet address changes
  useEffect(() => {
    if (!walletAddress) {
      navigate('/');
    } else {
      // Reset form when wallet changes
      setUsername('');
      setProfileImage(null);
      setPreviewUrl('');
      setError('');
      setStep('form');
    }
  }, [walletAddress, navigate]);
  const [username, setUsername] = useState('');
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [step, setStep] = useState<'form' | 'uploading' | 'blockchain' | 'success'>('form');
  const [error, setError] = useState<string>('');

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setProfileImage(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const generateENSName = (username: string): string => {
    return `${username.toLowerCase()}.delve.eth`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !profileImage) {
      setError('Please provide both username and profile picture');
      return;
    }

    try {
      setIsUploading(true);
      setError('');
      setStep('uploading');

      const contractService = new SmartContractService();
      const isRegistered = await contractService.isUserRegistered(walletAddress);
      
      if (isRegistered) {
        // User is already registered, fetch their profile
        const userData = await contractService.getUser(walletAddress);
        if (userData) {
          // Store existing user data locally
          localStorage.setItem('userProfile', JSON.stringify({
            address: walletAddress,
            username: userData.username,
            profilePicture: userData.profileHash,
            ensName: userData.ensName,
          }));
          
          setStep('success');
          setTimeout(() => onProfileCreated(), 1000);
          return;
        }
      }

      // If not registered or couldn't fetch profile, proceed with registration
      const imageUrl = await uploadToIPFS(profileImage);
      setStep('blockchain');
      
      const ensName = generateENSName(username);
      await contractService.registerUser(username, imageUrl, ensName);
      
      // Store user data locally
      localStorage.setItem('userProfile', JSON.stringify({
        address: walletAddress,
        username,
        profilePicture: imageUrl,
        ensName,
      }));
      
      setStep('success');
      setTimeout(() => onProfileCreated(), 2000);
      
    } catch (error) {
      console.error('Error in profile creation flow:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to process profile';
      setError(`Error: ${errorMessage}. Please try again.`);
      setStep('form');
    } finally {
      setIsUploading(false);
    }
  };

  const renderStepContent = () => {
    switch (step) {
      case 'uploading':
        return (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl mb-6 shadow-lg">
              <Upload className="w-10 h-10 text-white animate-bounce" />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-3">Uploading to IPFS</h3>
            <p className="text-gray-600 text-lg">Storing your profile on the decentralized web...</p>
            <div className="mt-4 flex justify-center">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse animation-delay-200"></div>
                <div className="w-2 h-2 bg-pink-500 rounded-full animate-pulse animation-delay-400"></div>
              </div>
            </div>
          </div>
        );
      
      case 'blockchain':
        return (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-2xl mb-6 shadow-lg relative">
              <Loader2 className="w-10 h-10 text-white animate-spin" />
              <Zap className="w-4 h-4 text-yellow-300 absolute -top-1 -right-1 animate-pulse" />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-3">Registering on Blockchain</h3>
            <p className="text-gray-600 text-lg">Creating your Web3 identity and ENS name...</p>
          </div>
        );
      
      case 'success':
        return (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-emerald-500 to-green-500 rounded-2xl mb-6 shadow-lg animate-pulse">
              <CheckCircle className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-3">Profile Created!</h3>
            <p className="text-gray-600 text-lg">Welcome to Delve! Entering...</p>
            <div className="mt-4">
              <Sparkles className="w-6 h-6 text-yellow-500 mx-auto animate-spin" />
            </div>
          </div>
        );
      
      default:
        return (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="text-center">
              <div className="relative inline-block group">
                <div className="w-32 h-32 bg-gradient-to-br from-gray-200 to-gray-300 rounded-3xl flex items-center justify-center overflow-hidden shadow-lg transition-all duration-300 group-hover:shadow-xl">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
                  ) : (
                    <User className="w-16 h-16 text-gray-400" />
                  )}
                </div>
                <label className="absolute -bottom-2 -right-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white p-3 rounded-2xl cursor-pointer transition-all duration-300 transform hover:scale-110 shadow-lg">
                  <Camera className="w-5 h-5" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
                {!previewUrl && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-3xl animate-pulse"></div>
                  </div>
                )}
              </div>
              <p className="text-gray-600 mt-4 font-medium">Upload your profile picture</p>
              <p className="text-gray-400 text-sm mt-1">This will be stored on IPFS</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-6 py-4 border border-gray-300 rounded-2xl focus:ring-2 focus:ring-purple-500 text-purple-500 focus:border-transparent outline-none transition-all duration-300 text-lg bg-gray-50 hover:bg-white"
                  placeholder="Enter your username"
                  required
                />
              </div>

              {username && (
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-2xl p-6">
                  <p className="text-purple-700 font-semibold mb-2">Your ENS Name:</p>
                  <p className="text-purple-800 font-mono text-lg bg-white/50 rounded-lg px-3 py-2">
                    {generateENSName(username)}
                  </p>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center space-x-3">
                  <AlertCircle className="w-6 h-6 text-red-500" />
                  <p className="text-red-700 font-medium">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isUploading || !username || !profileImage}
                className="w-full bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 hover:from-purple-600 hover:via-pink-600 hover:to-blue-600 text-white font-bold py-4 px-8 rounded-2xl transition-all duration-300 transform hover:scale-105 hover:shadow-2xl disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none text-lg"
              >
                Create Profile
              </button>
            </div>
          </form>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-60 h-60 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse animation-delay-4000"></div>
      </div>
      
      <div className="max-w-md w-full">
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 border border-white/20 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-3xl"></div>
          
          <div className="relative z-10">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-3">Create Your Profile</h1>
              <p className="text-gray-600 text-lg">Set up your Web3 identity</p>
              <div className="mt-4 bg-gray-50 p-4 rounded-2xl border border-gray-200 inline-block">
                <p className="text-xs font-medium text-gray-500 mb-1">Connected Wallet</p>
                <p className="font-mono text-sm text-gray-800 break-all">
                  {walletAddress || 'Not connected'}
                </p>
              </div>
            </div>

            {renderStepContent()}
          </div>
        </div>
      </div>
    </div>
  );
};