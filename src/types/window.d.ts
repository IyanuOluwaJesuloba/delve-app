import { MetaMaskInpageProvider } from '@metamask/providers';

type RequestArguments = {
  method: string;
  params?: unknown[] | object;
};

declare global {
  interface Window {
    ethereum?: MetaMaskInpageProvider & {
      isMetaMask?: boolean;
      request: (args: RequestArguments) => Promise<unknown>;
      on: (eventName: string | symbol, listener: (...args: unknown[]) => void) => void;
      removeListener: (eventName: string | symbol, listener: (...args: unknown[]) => void) => void;
    };
  }
}
