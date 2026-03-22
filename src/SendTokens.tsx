import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import {
  PublicKey,
  Transaction,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddressSync,
  createTransferInstruction,
  getMint,
  getAccount,
  createAssociatedTokenAccountInstruction,
} from '@solana/spl-token';
import React, { useState } from 'react';
import type { FC } from 'react';

export const SendTokens: FC = () => {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();

  const [mint, setMint] = useState('');
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState('');
  const [tokenInfo, setTokenInfo] = useState<{ decimals: number; symbol?: string } | null>(null);

  // Fetch token metadata when mint changes
  async function lookupMint() {
    if (!mint.trim()) return;
    setTokenInfo(null);
    try {
      const mintPubkey = new PublicKey(mint.trim());
      const mintData = await getMint(connection, mintPubkey);
      setTokenInfo({ decimals: mintData.decimals });
      setStatus(`✓ Token found — ${mintData.decimals} decimals`);
    } catch {
      setStatus('✕ Invalid mint address');
    }
  }

  async function handleSend() {
    if (!publicKey) return;
    setStatus('Preparing...');

    try {
      const mintPubkey = new PublicKey(mint.trim());
      const toPubkey = new PublicKey(to.trim());

      // Get mint info for decimals
      const mintData = await getMint(connection, mintPubkey);
      const decimals = mintData.decimals;

      // Compute raw amount: user types "5" for 5 tokens → 5 * 10^decimals
      const rawAmount = BigInt(Math.round(parseFloat(amount) * (10 ** decimals)));

      // Derive associated token accounts for sender and recipient
      const senderATA = getAssociatedTokenAddressSync(mintPubkey, publicKey);
      const recipientATA = getAssociatedTokenAddressSync(mintPubkey, toPubkey);

      const tx = new Transaction();

      // Check if recipient's token account exists — if not, create it
      try {
        await getAccount(connection, recipientATA);
      } catch {
        // Account doesn't exist, add instruction to create it
        tx.add(
          createAssociatedTokenAccountInstruction(
            publicKey,      // payer
            recipientATA,   // ATA to create
            toPubkey,       // owner of the new ATA
            mintPubkey,     // token mint
          )
        );
      }

      // Add the transfer instruction
      tx.add(
        createTransferInstruction(
          senderATA,     // from (your token account)
          recipientATA,  // to (their token account)
          publicKey,     // authority (you, the owner)
          rawAmount,     // amount in raw units
        )
      );

      setStatus('Awaiting approval...');
      const { context: { slot: minContextSlot }, value: { blockhash, lastValidBlockHeight } } =
        await connection.getLatestBlockhashAndContext();

      const signature = await sendTransaction(tx, connection, { minContextSlot });
      setStatus('Confirming...');
      await connection.confirmTransaction({ blockhash, lastValidBlockHeight, signature });

      setStatus(`✓ Sent! ${signature.slice(0, 8)}...`);
    } catch (err: any) {
      setStatus(`✕ ${err?.message || 'Failed'}`);
    }
  }

  if (!publicKey) {
    return <p style={{ color: '#888' }}>Connect your wallet to send tokens.</p>;
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '8px 12px', background: '#222', border: '1px solid #333',
    borderRadius: 6, color: '#eee', fontSize: '0.9rem', outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          style={{ ...inputStyle, flex: 1 }}
          placeholder="Token mint address"
          value={mint}
          onChange={e => setMint(e.target.value)}
          onBlur={lookupMint}
        />
        <button
          onClick={lookupMint}
          style={{
            padding: '8px 14px', background: '#333', color: '#eee', border: 'none',
            borderRadius: 6, cursor: 'pointer', fontSize: '0.8rem',
          }}
        >
          Lookup
        </button>
      </div>
      <input
        style={inputStyle}
        placeholder="Recipient address"
        value={to}
        onChange={e => setTo(e.target.value)}
      />
      <input
        style={inputStyle}
        type="number"
        step="any"
        min="0"
        placeholder={`Amount${tokenInfo ? ` (${tokenInfo.decimals} decimals)` : ''}`}
        value={amount}
        onChange={e => setAmount(e.target.value)}
      />

      <button
        onClick={handleSend}
        disabled={!mint.trim() || !to.trim() || !amount}
        style={{
          padding: '10px 20px', background: '#9945ff', color: '#fff', border: 'none',
          borderRadius: 6, fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem',
          opacity: (!mint.trim() || !to.trim() || !amount) ? 0.4 : 1,
        }}
      >
        Send Tokens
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
