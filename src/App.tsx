import React, { useMemo } from 'react';
import type { FC } from 'react';
import {
  ConnectionProvider,
  WalletProvider,
} from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { UnsafeBurnerWalletAdapter } from '@solana/wallet-adapter-unsafe-burner';
import {
  WalletModalProvider,
  WalletDisconnectButton,
  WalletMultiButton,
} from '@solana/wallet-adapter-react-ui';

import '@solana/wallet-adapter-react-ui/styles.css';
import './index.css';

import { SendSOL } from './SendSOL';
import { SignMessage } from './SignMessage';
import { SendTokens } from './SendTokens';

const HELIUS_RPC = 'https://mainnet.helius-rpc.com/?api-key=4631fe62-13b9-4df9-a94f-a3b24ed526aa';

export const App: FC = () => {
  const network = WalletAdapterNetwork.Mainnet;
  const endpoint = useMemo(() => HELIUS_RPC, []);

  const wallets = useMemo(
    () => [new UnsafeBurnerWalletAdapter()],
    [network]
  );

  const sectionStyle: React.CSSProperties = {
    border: '1px solid #333', borderRadius: 8, padding: 20, marginBottom: 20,
  };
  const headingStyle: React.CSSProperties = {
    fontSize: '1rem', fontWeight: 600, marginBottom: 14, color: '#ccc',
  };

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <div style={{ maxWidth: 600, margin: '0 auto', padding: '2rem 1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.4rem', margin: 0 }}>Solana Wallet</h1>
              <div style={{ display: 'flex', gap: 8 }}>
                <WalletMultiButton />
                <WalletDisconnectButton />
              </div>
            </div>

            <div style={sectionStyle}>
              <h2 style={headingStyle}>Send SOL</h2>
              <SendSOL />
            </div>

            <div style={sectionStyle}>
              <h2 style={headingStyle}>Sign Message</h2>
              <SignMessage />
            </div>

            <div style={sectionStyle}>
              <h2 style={headingStyle}>Send SPL Tokens</h2>
              <SendTokens />
            </div>
          </div>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
};

export default App;
