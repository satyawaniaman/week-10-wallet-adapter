import { WalletNotConnectedError } from '@solana/wallet-adapter-base';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import React, { useCallback, useEffect, useState } from 'react';
import type { FC } from 'react';

export const SendSOL: FC = () => {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();

  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [balance, setBalance] = useState<number | null>(null);
  const [status, setStatus] = useState<string>('');

  // Fetch balance on connect
  useEffect(() => {
    if (!publicKey) { setBalance(null); return; }
    let cancelled = false;
    const fetch = async () => {
      try {
        const bal = await connection.getBalance(publicKey);
        if (!cancelled) setBalance(bal / LAMPORTS_PER_SOL);
      } catch { /* ignore */ }
    };
    fetch();
    const id = setInterval(fetch, 15000);
    return () => { cancelled = true; clearInterval(id); };
  }, [publicKey, connection]);

  const handleSend = useCallback(async () => {
    if (!publicKey) throw new WalletNotConnectedError();
    setStatus('Preparing...');

    try {
      const toPubkey = recipient.trim()
        ? new PublicKey(recipient.trim())
        : Keypair.generate().publicKey;

      const lamports = amount
        ? Math.round(parseFloat(amount) * LAMPORTS_PER_SOL)
        : await connection.getMinimumBalanceForRentExemption(0);

      const tx = new Transaction().add(
        SystemProgram.transfer({ fromPubkey: publicKey, toPubkey, lamports })
      );

      setStatus('Awaiting approval...');
      const { context: { slot: minContextSlot }, value: { blockhash, lastValidBlockHeight } } =
        await connection.getLatestBlockhashAndContext();

      const signature = await sendTransaction(tx, connection, { minContextSlot });
      setStatus('Confirming...');
      await connection.confirmTransaction({ blockhash, lastValidBlockHeight, signature });

      setStatus(`✓ Confirmed: ${signature.slice(0, 8)}...`);
      const newBal = await connection.getBalance(publicKey);
      setBalance(newBal / LAMPORTS_PER_SOL);
    } catch (err: any) {
      setStatus(`✕ ${err?.message || 'Failed'}`);
    }
  }, [publicKey, sendTransaction, connection, recipient, amount]);

  if (!publicKey) {
    return <p style={{ color: '#888' }}>Connect your wallet above to get started.</p>;
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '8px 12px', background: '#222', border: '1px solid #333',
    borderRadius: 6, color: '#eee', fontSize: '0.9rem', outline: 'none',
  };

  return (
    <div>
      <p style={{ marginBottom: 12, color: '#aaa', fontSize: '0.85rem' }}>
        <strong>Address:</strong> {publicKey.toBase58().slice(0, 6)}...{publicKey.toBase58().slice(-4)}
        {' · '}
        <strong>Balance:</strong> {balance !== null ? `${balance.toFixed(4)} SOL` : '—'}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
        <input
          style={inputStyle}
          placeholder="Recipient (leave empty for random)"
          value={recipient}
          onChange={e => setRecipient(e.target.value)}
        />
        <input
          style={inputStyle}
          type="number"
          step="0.001"
          min="0"
          placeholder="Amount in SOL (default: rent-exempt min)"
          value={amount}
          onChange={e => setAmount(e.target.value)}
        />
        <button
          onClick={handleSend}
          disabled={!publicKey}
          style={{
            padding: '10px 20px', background: '#9945ff', color: '#fff', border: 'none',
            borderRadius: 6, fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem',
          }}
        >
          Send SOL
        </button>
      </div>

      {status && <p style={{ fontSize: '0.85rem', color: status.startsWith('✓') ? '#14f195' : status.startsWith('✕') ? '#f44' : '#999' }}>{status}</p>}
    </div>
  );
};
