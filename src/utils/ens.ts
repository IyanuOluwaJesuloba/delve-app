import {BrowserProvider } from 'ethers';

export class ENSService {
  private provider: BrowserProvider;

  constructor() {
    if (typeof window.ethereum === 'undefined') {
      throw new Error('Web3 provider not found');
    }
    this.provider = new BrowserProvider(window.ethereum);
  }

  async resolveENS(ensName: string): Promise<string | null> {
    try {
      const address = await this.provider.resolveName(ensName);
      return address;
    } catch (error) {
      console.error('Error resolving ENS name:', error);
      return null;
    }
  }

  async reverseResolveENS(address: string): Promise<string | null> {
    try {
      const ensName = await this.provider.lookupAddress(address);
      return ensName;
    } catch (error) {
      console.error('Error reverse resolving ENS:', error);
      return null;
    }
  }

  generateCustomENS(username: string, address: string): string {
    const shortAddress = address.slice(-6).toLowerCase();
    return `${username.toLowerCase()}-${shortAddress}.web3msg.eth`;
  }
}