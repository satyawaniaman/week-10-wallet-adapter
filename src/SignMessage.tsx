import { ed25519 } from '@noble/curves/ed25519';
import { useWallet } from '@solana/wallet-adapter-react';
import bs58 from 'bs58';
import React, { useState } from 'react';
import type { FC } from 'react';

export const SignMessage: FC = () => {
  const { publicKey, signMessage } = useWallet();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');

  async function onClick() {
    if (!publicKey) throw new Error('Wallet not connected!');
    if (!signMessage) throw new Error('Wallet does not support message signing!');

    setStatus('Signing...');

    try {
      const encodedMessage = new TextEncoder().encode(message);
      const signature = await signMessage(encodedMessage);

      if (!ed25519.verify(signature, encodedMessage, publicKey.toBytes())) {
        throw new Error('Message signature invalid!');
      }

      setStatus(`✓ Signature: ${bs58.encode(signature).slice(0, 16)}...`);
    } catch (err: any) {
      setStatus(`✕ ${err?.message || 'Signing failed'}`);
    }
  }

  if (!publicKey) {
    return <p style={{ color: '#888' }}>Connect your wallet to sign messages.</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <input
        style={{
          width: '100%', padding: '8px 12px', background: '#222', border: '1px solid #333',
          borderRadius: 6, color: '#eee', fontSize: '0.9rem', outline: 'none',
        }}
        type="text"
        placeholder="Enter message to sign"
        value={message}
        onChange={e => setMessage(e.target.value)}
      />
      <button
        onClick={onClick}
        disabled={!message.trim()}
        style={{
          padding: '10px 20px', background: '#14f195', color: '#111', border: 'none',
          borderRadius: 6, fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem',
          opacity: !message.trim() ? 0.4 : 1,
        }}
      >
        Sign Message
      </button>

      {status && (
        <p style={{
          fontSize: '0.85rem', wordBreak: 'break-all',
          color: status.startsWith('✓') ? '#14f195' : status.startsWith('✕') ? '#f44' : '#999',
        }}>
          {status}
        </p>
      )}
    </div>
  );
};
