export interface User {
    address: string;
    username: string;
    profilePicture: string;
    ensName?: string;
    isOnline: boolean;
    lastSeen: Date;
  }
  
  export interface Message {
    id: string;
    sender: string;
    recipient: string;
    content: string;
    timestamp: Date;
    type: 'text' | 'image' | 'file';
  }
  
  export interface Chat {
    id: string;
    participants: string[];
    lastMessage?: Message;
    unreadCount: number;
  }
  
  export interface WalletConnection {
    isConnected: boolean;
    address: string | null;
    chainId: number | null;
    balance: string | null;
  }