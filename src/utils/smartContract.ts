import { ethers, BrowserProvider } from 'ethers';


// Contract interface
export interface IUserRegistry extends ethers.Contract {
  // @ts-expect-error - The following methods are dynamically added by ethers.js
  registerUser: (username: string, profileHash: string, ensName: string) => Promise<ethers.ContractTransactionResponse>;
  
  // @ts-expect-error - The following methods are dynamically added by ethers.js
  getUser: (address: string) => Promise<[string, string, string] & {
    username: string;
    profileHash: string;
    ensName: string;
  }>;
  
  // @ts-expect-error - The following methods are dynamically added by ethers.js
  isUserRegistered: (address: string) => Promise<boolean>;
}

// Contract ABIs
const PROFILE_ABI = [
  // Add your profile and messaging contract ABI here
  'function getProfile(address user) view returns (string memory, string memory, string memory)',
  'function sendMessage(address to, string memory content) public',
  'event MessageSent(address indexed from, address indexed to, string content, uint256 timestamp)'
] as const;

const REGISTRATION_ABI = [
  'function registerUser(string memory username, string memory profileHash, string memory ensName) public',
  'function getUser(address userAddress) public view returns (string memory username, string memory profileHash, string memory ensName)',
  'function isUserRegistered(address userAddress) public view returns (bool)',
  'function getUserChats(address user) public view returns (string[] memory, address[][] memory, string[] memory, uint256[] memory)',
  'event UserRegistered(address indexed user, string username, string profileHash, string ensName)',
  'event ChatCreated(string chatId, address[] participants)'
] as const;

// const CHAT_ABI = [
//   'function getChat(string memory chatId) public view returns (address[] memory, string[] memory, uint256)',
//   'function sendMessage(string memory chatId, string memory content) public',
//   'function getMessages(string memory chatId, uint256 from, uint256 count) public view returns (Message[] memory)'
// ] as const;

// Contract addresses from environment variables
const PROFILE_CONTRACT_ADDRESS = import.meta.env.VITE_PROFILE_CONTRACT_ADDRESS;
const REGISTRATION_CONTRACT_ADDRESS = import.meta.env.VITE_REGISTRATION_CONTRACT_ADDRESS;

if (!PROFILE_CONTRACT_ADDRESS || !REGISTRATION_CONTRACT_ADDRESS) {
  throw new Error('Missing required contract addresses in environment variables');
}

export class SmartContractService {
  private provider: BrowserProvider;
  private profileContract: ethers.Contract | null = null;
  private registrationContract: ethers.Contract | null = null;
  // private chatContract: ethers.Contract | null = null;
  private jsonRpcProvider: ethers.JsonRpcProvider | null = null;

  constructor() {
    if (typeof window.ethereum === 'undefined' && !import.meta.env.VITE_SEPOLIA_RPC_URL) {
      throw new Error('Web3 provider not found and no RPC URL provided');
    }
    
    if (typeof window.ethereum !== 'undefined') {
      this.provider = new BrowserProvider(window.ethereum);
    } else if (import.meta.env.VITE_SEPOLIA_RPC_URL) {
      this.jsonRpcProvider = new ethers.JsonRpcProvider(import.meta.env.VITE_SEPOLIA_RPC_URL);
      this.provider = this.jsonRpcProvider as unknown as BrowserProvider;
    } else {
      throw new Error('No Web3 provider available');
    }
  }

  private async ensureContractsInitialized() {
    if (!this.profileContract || !this.registrationContract) {
      const signer = await this.provider.getSigner();
      
      this.profileContract = new ethers.Contract(
        PROFILE_CONTRACT_ADDRESS,
        PROFILE_ABI,
        signer
      );
      
      this.registrationContract = new ethers.Contract(
        REGISTRATION_CONTRACT_ADDRESS,
        REGISTRATION_ABI,
        signer
      ) as unknown as IUserRegistry;
    }
  }

  // Registration contract methods
  async registerUser(username: string, profileHash: string, ensName: string): Promise<string> {
    try {
      // Input validation
      if (!username || typeof username !== 'string') {
        throw new Error('Invalid username');
      }
      if (!profileHash || typeof profileHash !== 'string') {
        throw new Error('Invalid profile hash');
      }
      if (!ensName || typeof ensName !== 'string') {
        throw new Error('Invalid ENS name');
      }

      console.log('Registering user with:', { username, profileHash, ensName });
      
      await this.ensureContractsInitialized();
      if (!this.registrationContract) throw new Error('Registration contract not initialized');
      
      // Estimate gas first
      try {
        console.log('Estimating gas with parameters:', { 
          username, 
          profileHash,
          ensName,
          usernameLength: username.length,
          profileHashLength: profileHash.length,
          ensNameLength: ensName.length
        });
        
        const signer = await this.provider.getSigner();
        const fromAddress = await signer.getAddress();
        
        const gasEstimate = await this.registrationContract.registerUser.estimateGas(
          username, 
          profileHash, 
          ensName,
          { from: fromAddress }
        );
        
        console.log('Gas estimate:', gasEstimate.toString());
        
        // Add 20% buffer to the gas estimate
        const gasWithBuffer = (gasEstimate * BigInt(120)) / BigInt(100);
        console.log('Gas with 20% buffer:', gasWithBuffer);
        
      } catch (estimateError: unknown) {
        const errorObj = estimateError as { 
          reason?: string; 
          message?: string;
          code?: string | number;
          data?: { message?: string };
        };
        
        console.error('Gas estimation failed with details:', {
          reason: errorObj.reason,
          message: errorObj.message,
          code: errorObj.code,
          data: errorObj.data?.message
        });
        
        throw new Error(
          `Gas estimation failed: ${errorObj.reason || errorObj.message || 'Unknown error'}`
        );
      }
      
      // Send the transaction
      if (!this.registrationContract) throw new Error('Registration contract not initialized');
      const tx = await this.registrationContract.registerUser(username, profileHash, ensName);
      console.log('Transaction sent:', tx.hash);
      
      const receipt = await tx.wait();
      if (!receipt) throw new Error('Transaction failed - no receipt');
      
      console.log('Transaction mined:', receipt.transactionHash);
      return receipt.hash;
      
    } catch (error: unknown) {
      const errorObj = error as {
        reason?: string;
        message?: string;
        code?: string | number;
        data?: { message?: string };
        stack?: string;
      };

      console.error('Detailed error registering user:', {
        message: errorObj.message,
        code: errorObj.code,
        reason: errorObj.reason,
        data: errorObj.data,
        stack: errorObj.stack
      });
      
      let errorMessage = 'Failed to register user on blockchain';
      
      if (errorObj.reason) {
        errorMessage += `: ${errorObj.reason}`;
      } else if (errorObj.message) {
        errorMessage += `: ${errorObj.message}`;
      } else if (errorObj.data?.message) {
        errorMessage += `: ${errorObj.data.message}`;
      }
      
      throw new Error(errorMessage);
    }
  }

  // Profile contract methods
  async getProfile(address: string) {
    try {
      await this.ensureContractsInitialized();
      if (!this.profileContract) throw new Error('Profile contract not initialized');
      
      const profile = await this.profileContract.getProfile(address);
      return profile;
    } catch (error) {
      console.error('Error getting profile:', error);
      throw new Error('Failed to get profile');
    }
  }

  // Registration contract methods
  async getUser(address: string) {
    try {
      await this.ensureContractsInitialized();
      if (!this.registrationContract) throw new Error('Registration contract not initialized');
      
      const user = await this.registrationContract.getUser(address);
      if (!user || user.length < 3) throw new Error('Invalid user data');
      
      return {
        username: user[0],
        profileHash: user[1],
        ensName: user[2]
      };
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  }

  async isUserRegistered(address: string) {
    try {
      await this.ensureContractsInitialized();
      if (!this.registrationContract) throw new Error('Registration contract not initialized');
      
      const isRegistered = await this.registrationContract.isUserRegistered(address);
      return Boolean(isRegistered);
    } catch (error) {
      console.error('Error checking user registration:', error);
      return false;
    }
  }
}