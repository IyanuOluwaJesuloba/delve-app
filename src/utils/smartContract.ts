import { ethers, BrowserProvider } from 'ethers';

// Smart contract ABI for user registration
const USER_REGISTRY_ABI = [
  'function registerUser(string memory username, string memory profileHash, string memory ensName) public',
  'function getUser(address userAddress) public view returns (string memory username, string memory profileHash, string memory ensName)',
  'function isUserRegistered(address userAddress) public view returns (bool)',
  'event UserRegistered(address indexed user, string username, string profileHash, string ensName)',
] as const;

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

// Contract address (replace with your deployed contract)
const USER_REGISTRY_ADDRESS = '0x742d35CC6635C0532925a3b8D39AD5a3d5ac8E2F';

export class SmartContractService {
  private provider: BrowserProvider;
  private contract: IUserRegistry | null = null;

  constructor() {
    if (typeof window.ethereum === 'undefined') {
      throw new Error('Web3 provider not found');
    }
    
    this.provider = new BrowserProvider(window.ethereum);
  }

  private async ensureContractInitialized() {
    if (!this.contract) {
      const signer = await this.provider.getSigner();
      this.contract = new ethers.Contract(
        USER_REGISTRY_ADDRESS, 
        USER_REGISTRY_ABI, 
        signer
      ) as unknown as IUserRegistry;
    }
  }

  async registerUser(username: string, profileHash: string, ensName: string): Promise<string> {
    try {
      await this.ensureContractInitialized();
      if (!this.contract) throw new Error('Contract not initialized');
      
      const tx = await this.contract.registerUser(username, profileHash, ensName);
      const receipt = await tx.wait();
      if (!receipt) throw new Error('Transaction failed');
      return receipt.hash;
    } catch (error) {
      console.error('Error registering user:', error);
      throw new Error('Failed to register user on blockchain');
    }
  }

  async getUser(address: string) {
    try {
      await this.ensureContractInitialized();
      if (!this.contract) throw new Error('Contract not initialized');
      
      const user = await this.contract.getUser(address);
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
      await this.ensureContractInitialized();
      if (!this.contract) throw new Error('Contract not initialized');
      
      const isRegistered = await this.contract.isUserRegistered(address);
      return Boolean(isRegistered);
    } catch (error) {
      console.error('Error checking user registration:', error);
      return false;
    }
  }
}