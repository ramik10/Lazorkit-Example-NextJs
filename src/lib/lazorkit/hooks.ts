'use client';

/**
 * Lazorkit Custom Hooks
 * =====================
 * 
 * Reusable React hooks for common Lazorkit wallet operations.
 * These hooks abstract away complexity and provide a clean API.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useWallet } from '@lazorkit/wallet';
import { Connection, PublicKey, LAMPORTS_PER_SOL, TransactionInstruction } from '@solana/web3.js';
import { SOLANA_RPC_URL, DEFAULT_FEE_TOKEN } from './config';

// ============================================
// TYPES
// ============================================

export interface TransactionResult {
  signature: string;
  success: boolean;
  error?: string;
}

export interface SendTransactionOptions {
  /** Transaction instructions to execute */
  instructions: TransactionInstruction[];
  /** Token to pay fees with (default: USDC for gasless) */
  feeToken?: 'USDC' | 'SOL';
}

// ============================================
// useBalance Hook
// ============================================

/**
 * Hook to fetch and manage wallet balance
 * 
 * Features:
 * - Auto-fetches balance on wallet connection
 * - Provides manual refresh function
 * - Uses confirmed commitment for accurate balance
 * - Prevents duplicate fetches
 * 
 * @example
 * ```tsx
 * function WalletBalance() {
 *   const { balance, isLoading, refresh } = useBalance();
 *   
 *   return (
 *     <div>
 *       <span>{balance?.toFixed(4)} SOL</span>
 *       <button onClick={refresh}>Refresh</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useBalance() {
  const { isConnected, smartWalletPubkey } = useWallet();
  const [balance, setBalance] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastFetchedPubkey = useRef<string | null>(null);

  const fetchBalance = useCallback(async (pubkey: PublicKey) => {
    setIsLoading(true);
    setError(null);
    try {
      // Create connection with 'confirmed' commitment for accurate balance
      const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
      const lamports = await connection.getBalance(pubkey, 'confirmed');
      setBalance(lamports / LAMPORTS_PER_SOL);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch balance';
      setError(message);
      console.error('Failed to fetch balance:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    if (smartWalletPubkey) {
      fetchBalance(smartWalletPubkey);
    }
  }, [smartWalletPubkey, fetchBalance]);

  // Auto-fetch balance when wallet connects
  useEffect(() => {
    if (isConnected && smartWalletPubkey) {
      const pubkeyStr = smartWalletPubkey.toBase58();
      // Only fetch if this is a new wallet connection
      if (lastFetchedPubkey.current !== pubkeyStr) {
        lastFetchedPubkey.current = pubkeyStr;
        fetchBalance(smartWalletPubkey);
      }
    } else {
      setBalance(null);
      lastFetchedPubkey.current = null;
    }
  }, [isConnected, smartWalletPubkey, fetchBalance]);

  return {
    /** Current balance in SOL (null if not fetched) */
    balance,
    /** True while fetching balance */
    isLoading,
    /** Error message if fetch failed */
    error,
    /** Manually refresh the balance */
    refresh,
  };
}

// ============================================
// useSendTransaction Hook
// ============================================

/**
 * Hook for sending transactions with gasless support
 * 
 * Features:
 * - Simplified transaction sending API
 * - Automatic error handling
 * - Loading state management
 * - Gasless transactions via USDC fees
 * 
 * @example
 * ```tsx
 * function SendButton() {
 *   const { sendTransaction, isLoading, lastSignature, error } = useSendTransaction();
 *   
 *   const handleSend = async () => {
 *     const result = await sendTransaction({
 *       instructions: [
 *         SystemProgram.transfer({
 *           fromPubkey: wallet.publicKey,
 *           toPubkey: recipient,
 *           lamports: LAMPORTS_PER_SOL * 0.1,
 *         }),
 *       ],
 *     });
 *     
 *     if (result.success) {
 *       console.log('Transaction sent:', result.signature);
 *     }
 *   };
 *   
 *   return <button onClick={handleSend} disabled={isLoading}>Send</button>;
 * }
 * ```
 */
export function useSendTransaction() {
  const { signAndSendTransaction, isConnected, smartWalletPubkey } = useWallet();
  const [isLoading, setIsLoading] = useState(false);
  const [lastSignature, setLastSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sendTransaction = useCallback(
    async (options: SendTransactionOptions): Promise<TransactionResult> => {
      // Validate wallet connection
      if (!isConnected || !smartWalletPubkey) {
        const errorMsg = 'Wallet not connected';
        setError(errorMsg);
        return { signature: '', success: false, error: errorMsg };
      }

      setIsLoading(true);
      setError(null);
      setLastSignature(null);

      try {
        const signature = await signAndSendTransaction({
          instructions: options.instructions,
          transactionOptions: {
            feeToken: options.feeToken || DEFAULT_FEE_TOKEN,
          },
        });

        setLastSignature(signature);
        return { signature, success: true };
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Transaction failed';
        setError(errorMsg);
        console.error('Transaction failed:', err);
        return { signature: '', success: false, error: errorMsg };
      } finally {
        setIsLoading(false);
      }
    },
    [isConnected, smartWalletPubkey, signAndSendTransaction]
  );

  const reset = useCallback(() => {
    setLastSignature(null);
    setError(null);
  }, []);

  return {
    /** Send a transaction with the given instructions */
    sendTransaction,
    /** True while transaction is being sent */
    isLoading,
    /** Signature of the last successful transaction */
    lastSignature,
    /** Error message if transaction failed */
    error,
    /** Reset the transaction state */
    reset,
    /** Whether wallet is connected and ready */
    isReady: isConnected && !!smartWalletPubkey,
  };
}

// ============================================
// useLazorkitWallet Hook
// ============================================

/**
 * Comprehensive hook combining all wallet functionality
 * 
 * This is a convenience hook that combines:
 * - Wallet connection state from @lazorkit/wallet
 * - Balance fetching from useBalance
 * - Transaction sending from useSendTransaction
 * 
 * @example
 * ```tsx
 * function WalletComponent() {
 *   const {
 *     // Connection
 *     connect,
 *     disconnect,
 *     isConnected,
 *     walletAddress,
 *     
 *     // Balance
 *     balance,
 *     refreshBalance,
 *     
 *     // Transactions
 *     sendTransaction,
 *     isSending,
 *   } = useLazorkitWallet();
 *   
 *   // ... use the wallet
 * }
 * ```
 */
export function useLazorkitWallet() {
  const wallet = useWallet();
  const balanceHook = useBalance();
  const txHook = useSendTransaction();

  return {
    // Connection
    connect: wallet.connect,
    disconnect: wallet.disconnect,
    isConnected: wallet.isConnected,
    smartWalletPubkey: wallet.smartWalletPubkey,
    walletAddress: wallet.smartWalletPubkey?.toBase58() || null,
    
    // Balance
    balance: balanceHook.balance,
    isLoadingBalance: balanceHook.isLoading,
    balanceError: balanceHook.error,
    refreshBalance: balanceHook.refresh,
    
    // Transactions
    sendTransaction: txHook.sendTransaction,
    isSending: txHook.isLoading,
    lastSignature: txHook.lastSignature,
    txError: txHook.error,
    resetTx: txHook.reset,
  };
}

