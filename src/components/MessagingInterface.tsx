import React, { useState, useEffect } from 'react';
import { Send, Search, MoreVertical, Phone, Video, Settings, LogOut, MessageCircle, Users } from 'lucide-react';
import { User } from '../types/index';
import { useWallet } from '../hooks/useWallet';
import { SmartContractService } from '../utils/smartContract';

// Define the Message interface to match our usage
type Message = {
  id: string;
  sender: string;
  recipient: string;
  content: string;
  timestamp: string;
  type: 'text' | 'image' | 'file';
};

interface Chat {
  id: string;
  participants: string[];
  lastMessage: Message;
  unreadCount: number;
}

interface MessagingInterfaceProps {
  user: User;
  onLogout: () => void;
}

export const MessagingInterface: React.FC<MessagingInterfaceProps> = ({ user, onLogout }) => {
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [chats, setChats] = useState<Chat[]>([
    {
      id: '1',
      participants: [user.address, '0x742d35CC6635C0532925a3b8D39AD5a3d5ac8E2F'],
      lastMessage: {
        id: '1',
        sender: '0x742d35CC6635C0532925a3b8D39AD5a3d5ac8E2F',
        recipient: user.address,
        content: 'Hey there, Welcome to Delve! Your go to Delve!',
        timestamp: new Date().toISOString(),
        type: 'text' as const
      },
      unreadCount: 1
    }
  ]);
  const [searchTerm, setSearchTerm] = useState('');
  const { disconnectWallet } = useWallet();

  // Profile details to display for the signed-in user (prefer Create Profile data, name = ENS if present)
  const [currentProfile, setCurrentProfile] = useState<{ displayName: string; avatarUrl?: string }>(
    () => ({
      displayName: user.ensName || user.username,
      avatarUrl: (() => {
        const hash = user.profilePicture;
        if (!hash) return undefined;
        if (hash.startsWith('http')) return hash;
        const cleaned = hash.replace(/^ipfs:\/\//, '');
        return `https://ipfs.io/ipfs/${cleaned}`;
      })(),
    })
  );
  const [addressProfiles, setAddressProfiles] = useState<Record<string, { username?: string; ensName?: string; avatarUrl?: string }>>({});
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Reset UI state when the signed-in user changes and prioritize local profile data
  useEffect(() => {
    // Reset selected chat
    setSelectedChat(null);
    // Reset chats to use the new user's address
    setChats([]);
    // Reset current profile to the Create Profile details (ENS preferred)
    setCurrentProfile({
      displayName: user.ensName || user.username,
      avatarUrl: (() => {
        const hash = user.profilePicture;
        if (!hash) return undefined;
        if (hash.startsWith('http')) return hash;
        const cleaned = hash.replace(/^ipfs:\/\//, '');
        return `https://ipfs.io/ipfs/${cleaned}`;
      })(),
    });
    // Clear any cached address profiles to avoid showing stale avatars/names
    setAddressProfiles({});
  }, [user.address, user.ensName, user.profilePicture, user.username]);

  const ipfsToHttp = (hash?: string) => {
    if (!hash) return undefined;
    if (hash.startsWith('http')) return hash;
    const cleaned = hash.replace(/^ipfs:\/\//, '');
    return `https://ipfs.io/ipfs/${cleaned}`;
  };

  useEffect(() => {
    let mounted = true;
    const svc = new SmartContractService();
    const load = async () => {
      try {
        if (!user?.address) return;
        const data = await svc.getUser(user.address);
        if (!mounted || !data) return;
        // Only fill avatar from contract if missing locally; keep displayName from Create Profile
        setCurrentProfile(prev => ({
          displayName: prev.displayName,
          avatarUrl: prev.avatarUrl || ipfsToHttp(data.profileHash) || prev.avatarUrl,
        }));
      } catch {
        // Keep existing local details from Create Profile
        setCurrentProfile(prev => prev);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [user.address]);

  // Prefetch profiles for chat participants (other than current user)
  useEffect(() => {
    let mounted = true;
    const svc = new SmartContractService();
    const fetchFor = async (addr: string) => {
      try {
        const data = await svc.getUser(addr);
        if (!mounted || !data) return;
        setAddressProfiles(prev => ({
          ...prev,
          [addr]: {
            // Treat username as the ENS name
            username: (data.ensName || data.username) || undefined,
            ensName: (data.ensName || data.username) || undefined,
            avatarUrl: ipfsToHttp(data.profileHash),
          },
        }));
      } catch {
        // ignore, use fallback display
      }
    };
    const others = Array.from(
      new Set(
        chats.flatMap(c => c.participants.filter(p => p.toLowerCase() !== user.address.toLowerCase()))
      )
    );
    others.forEach(addr => {
      if (!addressProfiles[addr]) fetchFor(addr);
    });
    return () => {
      mounted = false;
    };
  }, [chats, user.address, addressProfiles]);

  // Close the user menu when switching chats
  useEffect(() => {
    setShowUserMenu(false);
  }, [selectedChat?.id]);

  // Load all registered users and populate chat list (excluding current user)
  useEffect(() => {
    let mounted = true;
    const svc = new SmartContractService();
    const loadUsers = async () => {
      try {
        if (!user?.address) return;
        const all = await svc.getAllUsers();
        if (!mounted) return;
        const others = (all || [])
          .map(a => a?.toLowerCase())
          .filter((a): a is string => !!a && a !== user.address.toLowerCase());
        // Keep the default welcome chat, then add each user as a chat
        setChats(prev => {
          // Preserve the welcome chat with id '1' if present
          const base = prev.find(c => c.id === '1') ? prev.filter(c => c.id === '1') : [];
          const newChats: Chat[] = others.map((addr, idx) => ({
            id: `u-${addr}`,
            participants: [user.address, addr],
            lastMessage: {
              id: `m-${Date.now()}-${idx}`,
              sender: addr,
              recipient: user.address,
              content: 'Start a conversation',
              timestamp: new Date().toISOString(),
              type: 'text'
            },
            unreadCount: 0,
          }));
          // Avoid duplicates by id
          const mergedMap = new Map<string, Chat>();
          [...base, ...newChats].forEach(c => mergedMap.set(c.id, c));
          return Array.from(mergedMap.values());
        });
      } catch {
        // ignore fetch errors for now
      }
    };
    loadUsers();
    return () => { mounted = false; };
  }, [user.address]);

  // Basic handlers for call buttons
  const handleVoiceCall = () => {
    if (!selectedChat) return;
    const other = selectedChat.participants.find(p => p !== user.address) || selectedChat.participants[0];
    const name = addressProfiles[other]?.username || addressProfiles[other]?.ensName || `${other.slice(0, 6)}...${other.slice(-4)}`;
    alert(`Voice call (placeholder) with ${name}`);
  };

  const handleVideoCall = () => {
    if (!selectedChat) return;
    const other = selectedChat.participants.find(p => p !== user.address) || selectedChat.participants[0];
    const name = addressProfiles[other]?.username || addressProfiles[other]?.ensName || `${other.slice(0, 6)}...${other.slice(-4)}`;
    alert(`Video call (placeholder) with ${name}`);
  };

  const toggleUserMenu = () => setShowUserMenu(v => !v);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    // Create a new message
    const message: Message = {
      id: Date.now().toString(),
      sender: user.address,
      recipient: selectedChat.participants.find(p => p !== user.address) || '',
      content: newMessage,
      timestamp: new Date().toISOString(),
      type: 'text'
    };

    // Update the chat's last message directly
    const updatedChat: Chat = {
      ...selectedChat,
      lastMessage: message,
      unreadCount: 0
    };
    
    setSelectedChat(updatedChat);
    setNewMessage('');
  };

  const handleLogout = () => {
    disconnectWallet();
    localStorage.removeItem('userProfile');
    onLogout();
  };

  // Main chat interface
  return (
    <div className="h-screen flex bg-gradient-to-br from-slate-50 to-purple-50">
      {/* Sidebar */}
      <div className="w-100 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 flex flex-col shadow-xl">
        {/* Header */}
        <div className="p-6 border-b border-gray-200/50 bg-gradient-to-r from-purple-500/5 to-pink-500/5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="relative">
                {currentProfile.avatarUrl ? (
                  <img 
                    src={currentProfile.avatarUrl} 
                    alt={currentProfile.displayName}
                    className="w-12 h-12 rounded-2xl object-cover shadow-lg"
                    onError={() => setCurrentProfile(prev => ({ ...prev, avatarUrl: undefined }))}
                  />
                ) : (
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-400 via-pink-400 to-blue-400 rounded-2xl flex items-center justify-center text-white font-bold shadow-lg">
                    {currentProfile.displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-400 border-2 border-white rounded-full"></div>
              </div>
              <div>
                <h2 className="font-bold text-gray-800 text-lg">{currentProfile.displayName}</h2>
                <p className="text-sm text-emerald-500 font-medium">● Online</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button className="p-2 hover:bg-purple-100 rounded-xl transition-all duration-200 hover:scale-110">
                <Settings className="w-5 h-5 text-gray-600" />
              </button>
              <button 
                onClick={handleLogout}
                className="p-2 hover:bg-red-100 rounded-xl transition-all duration-200 hover:scale-110"
              >
                <LogOut className="w-5 h-5 text-red-500" />
              </button>
            </div>
          </div>
          
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search chats..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-100/80 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all duration-200 text-gray-700"
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-purple-200 scrollbar-track-transparent">
              {chats
                .filter((chat) => {
                  if (!searchTerm.trim()) return true;
                  const otherParticipant = chat.participants.find(p => p !== user.address) || chat.participants[0];
                  const p = addressProfiles[otherParticipant];
                  const term = searchTerm.toLowerCase();
                  return (
                    otherParticipant.toLowerCase().includes(term) ||
                    (p?.username && p.username.toLowerCase().includes(term)) ||
                    (p?.ensName && p.ensName.toLowerCase().includes(term))
                  );
                })
                .map((chat) => {
                const otherParticipant = chat.participants.find(p => p !== user.address) || chat.participants[0];
                const otherProfile = addressProfiles[otherParticipant];
                return (
                  <div
                    key={chat.id}
                    onClick={() => setSelectedChat(chat)}
                    className={`p-4 border-b border-gray-100/50 cursor-pointer hover:bg-purple-50/50 transition-all duration-200 ${
                      selectedChat?.id === chat.id ? 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200/50 shadow-sm' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      {otherProfile?.avatarUrl ? (
                        <img
                          src={otherProfile.avatarUrl}
                          alt={otherProfile.username || otherProfile.ensName || otherParticipant}
                          className="w-14 h-14 rounded-2xl object-cover shadow-lg"
                        />
                      ) : (
                        <div className="w-14 h-14 bg-gradient-to-br from-purple-400 via-pink-400 to-blue-400 rounded-2xl flex items-center justify-center text-white font-bold shadow-lg">
                          {otherParticipant.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-gray-900 truncate text-lg">
                            {otherProfile?.username || otherProfile?.ensName || `${otherParticipant.slice(0, 6)}...${otherParticipant.slice(-4)}`}
                          </h3>
                          <span className="text-sm text-gray-500 font-medium">
                            {chat.lastMessage?.timestamp ? 
                              new Date(chat.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 
                              '2m'}
                          </span>
                        </div>
                        <p className="text-gray-600 truncate">
                          {chat.lastMessage?.content || 'No messages yet'}
                        </p>
                      </div>
                      {chat.unreadCount > 0 && (
                        <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-lg animate-pulse">
                          {chat.unreadCount}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="p-6 bg-white/80 backdrop-blur-xl border-b border-gray-200/50 flex items-center justify-between shadow-sm">
              {/* Left: Avatar */}
              <div className="flex items-center space-x-3">
                {(() => {
                  const other = selectedChat.participants.find(p => p !== user.address) || selectedChat.participants[0];
                  const p = addressProfiles[other];
                  return p?.avatarUrl ? (
                    <img
                      src={p.avatarUrl}
                      alt={p.ensName || other}
                      className="w-12 h-12 rounded-2xl object-cover shadow-lg"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-400 via-pink-400 to-blue-400 rounded-2xl flex items-center justify-center text-white font-bold shadow-lg">
                      {other.slice(-2).toUpperCase()}
                    </div>
                  );
                })()}
              </div>
              {/* Middle: Name */}
              <div>
                {(() => {
                  const other = selectedChat.participants.find(p => p !== user.address) || selectedChat.participants[0];
                  const p = addressProfiles[other];
                  return (
                    <h3 className="font-bold text-gray-800 text-lg">
                      {p?.username || p?.ensName || `${other.slice(0, 6)}...${other.slice(-4)}`}
                    </h3>
                  );
                })()}
                <p className="text-sm text-emerald-500 font-medium">● Online</p>
              </div>
              {/* Right: Actions */}
              <div className="flex items-center space-x-2 relative">
                <button onClick={handleVoiceCall} className="p-3 hover:bg-purple-100 rounded-2xl transition-all duration-200 hover:scale-110">
                  <Phone className="w-5 h-5 text-gray-600" />
                </button>
                <button onClick={handleVideoCall} className="p-3 hover:bg-purple-100 rounded-2xl transition-all duration-200 hover:scale-110">
                  <Video className="w-5 h-5 text-gray-600" />
                </button>
                <button onClick={toggleUserMenu} className="p-3 hover:bg-purple-100 rounded-2xl transition-all duration-200 hover:scale-110">
                  <MoreVertical className="w-5 h-5 text-gray-600" />
                </button>
                {showUserMenu && (
                  (() => {
                    const other = selectedChat.participants.find(p => p !== user.address) || selectedChat.participants[0];
                    const p = addressProfiles[other];
                    const display = p?.username || p?.ensName || `${other.slice(0,6)}...${other.slice(-4)}`;
                    return (
                      <div className="absolute right-0 top-14 w-64 bg-white border border-gray-200 rounded-xl shadow-xl p-4 z-20">
                        <div className="flex items-center space-x-3 mb-3">
                          {p?.avatarUrl ? (
                            <img src={p.avatarUrl} alt={display} className="w-10 h-10 rounded-xl object-cover" />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-400 via-pink-400 to-blue-400 rounded-xl flex items-center justify-center text-white font-bold">
                              {other.slice(0,2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-800 truncate">{display}</div>
                          <div className="text-xs text-gray-500 truncate">{other}</div>
                        </div>
                      </div>
                      <div className="text-sm text-gray-600">
                        <div><span className="font-medium">ENS:</span> {p?.ensName || '—'}</div>
                        <div className="truncate"><span className="font-medium">Address:</span> {other}</div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gradient-to-b from-purple-50/30 to-pink-50/30 scrollbar-thin scrollbar-thumb-purple-200 scrollbar-track-transparent">
            {selectedChat?.lastMessage && (
              <div
                key={selectedChat.lastMessage.id}
                className={`flex ${selectedChat.lastMessage.sender === user.address ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`rounded-2xl px-4 py-2 max-w-xs shadow-sm ${
                  selectedChat.lastMessage.sender === user.address
                    ? 'bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 text-white rounded-tr-lg shadow-lg'
                    : 'bg-white text-gray-800 rounded-tl-lg shadow-lg border border-gray-100'
                }`}>
                  <p className="text-lg">{selectedChat.lastMessage.content}</p>
                  <p className={`text-sm mt-2 font-medium ${
                    selectedChat.lastMessage.sender === user.address ? 'text-purple-200' : 'text-gray-500'
                  }`}>
                    {new Date(selectedChat.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Message Input */}
          <div className="p-6 bg-white/80 backdrop-blur-xl border-t border-gray-200/50">
            <form onSubmit={sendMessage} className="flex items-center space-x-3">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-6 py-4 bg-gray-100/80 text-black rounded-3xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all duration-200 text-lg"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                className="bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 hover:from-purple-600 hover:via-pink-600 hover:to-blue-600 text-white p-4 rounded-3xl transition-all duration-300 transform hover:scale-110 hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </> 
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-purple-50/50 to-pink-50/50">
            <div className="text-center">
              <div className="w-24 h-24 bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
                <MessageCircle className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">Welcome to Delve</h3>
              <p className="text-gray-600 text-lg mb-6">Select a chat to start messaging on the decentralized web</p>
              <div className="flex items-center justify-center space-x-2 text-purple-500">
                <Users className="w-5 h-5" />
                <span className="font-medium">Secure • Decentralized • Private</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};