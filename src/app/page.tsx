'use client';

/**
 * Lazorkit Wallet Demo
 * ====================
 * 
 * This is a complete example of integrating Lazorkit wallet into a Next.js app.
 * 
 * FEATURES DEMONSTRATED:
 * ----------------------
 * 1. Passkey-based wallet connection (no seed phrases!)
 * 2. Gasless transactions (users pay fees in USDC, not SOL)
 * 3. SOL transfers with real-time balance updates
 * 
 * KEY CONCEPTS:
 * -------------
 * - useWallet(): Hook from @lazorkit/wallet for wallet operations
 * - connect(): Opens passkey authentication flow
 * - signAndSendTransaction(): Signs and sends transactions via passkey
 * - feeToken: 'USDC' enables gasless mode (paymaster pays SOL fees)
 * 
 * @see src/lib/lazorkit/ for reusable hooks and utilities
 * @see providers.tsx for LazorkitProvider setup
 */

import { useWallet } from '@lazorkit/wallet';
import { SystemProgram } from '@solana/web3.js';
import { useState } from 'react';
import {
  useBalance,
  useSendTransaction,
  truncateAddress,
  copyToClipboard,
  validateSolAmount,
  validateRecipient,
  solToLamports,
  getExplorerUrl,
  APP_NAME,
  SOLANA_NETWORK,
  DEFAULT_FEE_TOKEN,
} from '@/lib/lazorkit';

export default function Home() {
  // ============================================
  // WALLET HOOKS
  // ============================================
  
  /**
   * useWallet() - Core Lazorkit Hook
   * 
   * Provides access to:
   * - connect(): Initiates passkey authentication
   * - disconnect(): Disconnects the wallet
   * - isConnected: Boolean indicating connection status
   * - smartWalletPubkey: The user's smart wallet public key
   * - signAndSendTransaction(): Signs and sends a transaction
   */
  const { connect, disconnect, isConnected, smartWalletPubkey } = useWallet();
  
  /**
   * useBalance() - Custom Hook for Balance Management
   * 
   * Automatically fetches balance when wallet connects.
   * Provides refresh function for manual updates.
   * 
   * @see src/lib/lazorkit/hooks.ts
   */
  const { balance, isLoading: isLoadingBalance, refresh: refreshBalance } = useBalance();
  
  /**
   * useSendTransaction() - Custom Hook for Transactions
   * 
   * Simplifies transaction sending with:
   * - Loading state management
   * - Error handling
   * - Gasless transaction support
   * 
   * @see src/lib/lazorkit/hooks.ts
   */
  const { sendTransaction, isLoading: isSending, lastSignature, error: txError, reset: resetTx } = useSendTransaction();

  // ============================================
  // FORM STATE
  // ============================================
  
  const [sendAmount, setSendAmount] = useState('0.1');
  const [recipient, setRecipient] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // ============================================
  // HANDLERS
  // ============================================

  /**
   * Connect Wallet
   * 
   * Initiates the passkey authentication flow:
   * 1. Opens Lazorkit portal in a popup
   * 2. User authenticates with passkey (fingerprint/Face ID)
   * 3. Portal returns the smart wallet public key
   * 4. Wallet is now connected and ready for transactions
   * 
   * feeMode: 'paymaster' enables gasless transactions
   */
  const handleConnect = async () => {
    setValidationError(null);
    try {
      await connect({ feeMode: 'paymaster' });
    } catch (err) {
      setValidationError('Failed to connect wallet');
      console.error('Connection failed:', err);
    }
  };

  /**
   * Disconnect Wallet
   * 
   * Clears the wallet connection state.
   * User will need to re-authenticate to use the wallet again.
   */
  const handleDisconnect = async () => {
    resetTx();
    setValidationError(null);
    await disconnect();
  };

  /**
   * Send SOL Transaction
   * 
   * Creates and sends a SOL transfer transaction:
   * 1. Validates recipient address and amount
   * 2. Creates SystemProgram.transfer instruction
   * 3. Sends via signAndSendTransaction with gasless mode
   * 4. User signs with passkey (biometric prompt)
   * 5. Paymaster wraps transaction and pays SOL fees
   * 6. User's USDC is charged for the fee equivalent
   * 
   * IMPORTANT: The feeToken option enables gasless transactions.
   * When set to 'USDC', the paymaster service:
   * - Wraps your transaction
   * - Pays the SOL transaction fee
   * - Charges the user's USDC for the equivalent amount
   */
  const handleSendTransaction = async () => {
    if (!isConnected || !smartWalletPubkey) {
      setValidationError('Please connect your wallet first');
      return;
    }

    // Validate amount
    const amountResult = validateSolAmount(sendAmount);
    if (!amountResult.valid) {
      setValidationError(amountResult.error || 'Invalid amount');
      return;
    }

    // Validate recipient
    const recipientResult = validateRecipient(recipient);
    if (!recipientResult.valid || !recipientResult.pubkey) {
      setValidationError(recipientResult.error || 'Invalid recipient');
      return;
    }

    setValidationError(null);

    // Send transaction using the custom hook
    const result = await sendTransaction({
      instructions: [
        // SystemProgram.transfer creates a native SOL transfer instruction
        SystemProgram.transfer({
          fromPubkey: smartWalletPubkey,      // User's smart wallet
          toPubkey: recipientResult.pubkey,    // Recipient address
          lamports: solToLamports(amountResult.value), // Amount in lamports
        }),
      ],
      // Use USDC for gasless transactions (configured via env)
      feeToken: DEFAULT_FEE_TOKEN,
    });

    if (result.success) {
      // Refresh balance after successful transaction
      setTimeout(refreshBalance, 1000);
    }
  };

  /**
   * Handle Address Copy
   * Uses the copyToClipboard utility for cross-browser support
   */
  const handleCopyAddress = () => {
    if (smartWalletPubkey) {
      copyToClipboard(smartWalletPubkey.toBase58());
    }
  };

  // Combined error state
  const error = validationError || txError;

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="app-container">
      {/* Ambient background effects */}
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      
      {/* Header */}
      <header className="header">
        <div className="logo">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path d="M16 2L4 8v16l12 6 12-6V8L16 2z" stroke="currentColor" strokeWidth="2" fill="none"/>
            <path d="M16 10l-6 3v6l6 3 6-3v-6l-6-3z" fill="currentColor"/>
          </svg>
          <span>{APP_NAME}</span>
        </div>
        
        {/* Network Status Indicator */}
        {isConnected ? (
          <div className="wallet-status connected">
            <span className="status-dot" />
            <span>{SOLANA_NETWORK === 'mainnet-beta' ? 'Mainnet' : 'Devnet'}</span>
          </div>
        ) : (
          <div className="wallet-status">
            <span className="status-dot offline" />
            <span>Not Connected</span>
          </div>
        )}
      </header>

      <main className="main-content">
        {/* ============================================
            CONNECT SCREEN
            Shown when wallet is not connected
            ============================================ */}
        {!isConnected ? (
          <section className="connect-section">
            <div className="connect-card">
              <div className="connect-icon">
                <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                  <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4"/>
                  <path d="M32 20v24M20 32h24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <h1>Connect Your Wallet</h1>
              <p>
                Connect to Lazorkit smart wallet to send transactions on Solana 
                {SOLANA_NETWORK === 'mainnet-beta' ? '' : ` ${SOLANA_NETWORK}`} with gasless experience.
              </p>
              <button className="btn btn-primary btn-lg" onClick={handleConnect}>
                Connect Wallet
              </button>
              {error && (
                <div className="alert alert-error" style={{ marginTop: '16px' }}>
                  {error}
                </div>
              )}
            </div>
          </section>
        ) : (
          /* ============================================
             DASHBOARD
             Shown when wallet is connected
             ============================================ */
          <section className="dashboard">
            {/* Wallet Info Card */}
            <div className="card wallet-card">
              <div className="card-header">
                <h2>Smart Wallet</h2>
                <button className="btn btn-ghost btn-sm" onClick={handleDisconnect}>
                  Disconnect
                </button>
              </div>
              
              {/* Wallet Address (clickable to copy) */}
              <div className="wallet-address" onClick={handleCopyAddress}>
                <code>
                  {smartWalletPubkey ? truncateAddress(smartWalletPubkey.toBase58()) : '—'}
                </code>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M4 4v10h10V4H4zM3 2h12a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V3a1 1 0 011-1z"/>
                  <path d="M1 1h10v2H3v8H1V1z" opacity="0.5"/>
                </svg>
              </div>

              {/* Balance Display */}
              <div className="balance-display">
                <span className="balance-label">Balance</span>
                <div className="balance-value">
                  {isLoadingBalance ? (
                    <span className="loading-shimmer">Loading...</span>
                  ) : (
                    <>
                      <span className="amount">{balance !== null ? balance.toFixed(4) : '—'}</span>
                      <span className="currency">SOL</span>
                    </>
                  )}
                </div>
                <button 
                  className="btn btn-ghost btn-sm refresh-btn" 
                  onClick={refreshBalance} 
                  disabled={isLoadingBalance}
                >
                  <svg 
                    width="16" 
                    height="16" 
                    viewBox="0 0 16 16" 
                    fill="currentColor" 
                    className={isLoadingBalance ? 'spinning' : ''}
                  >
                    <path d="M14 8a6 6 0 11-1.5-4H10v2h5V1h-2v2.1A8 8 0 108 16a8 8 0 007.75-6h-2.02A6 6 0 0114 8z"/>
                  </svg>
                </button>
              </div>
            </div>

            {/* Send Transaction Card */}
            <div className="card send-card">
              <div className="card-header">
                <h2>Send SOL</h2>
                <span className="badge">Gasless via {DEFAULT_FEE_TOKEN}</span>
              </div>

              {/* Recipient Address Input */}
              <div className="form-group">
                <label>Recipient Address</label>
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value.trim())}
                  placeholder="Enter Solana address..."
                  className="input"
                  spellCheck={false}
                  autoComplete="off"
                />
              </div>

              {/* Amount Input */}
              <div className="form-group">
                <label>Amount (SOL)</label>
                <div className="input-with-suffix">
                  <input
                    type="number"
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                    placeholder="0.0"
                    step="0.01"
                    min="0"
                    className="input"
                  />
                  <span className="suffix">SOL</span>
                </div>
                {/* Quick Amount Buttons */}
                <div className="quick-amounts">
                  {['0.01', '0.05', '0.1', '0.5'].map((amt) => (
                    <button 
                      key={amt} 
                      className="btn btn-chip" 
                      onClick={() => setSendAmount(amt)}
                    >
                      {amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Send Button */}
              <button
                className="btn btn-primary btn-full"
                onClick={handleSendTransaction}
                disabled={isSending}
              >
                {isSending ? (
                  <>
                    <span className="spinner" />
                    Sending...
                  </>
                ) : (
                  'Send Transaction'
                )}
              </button>

              {/* Error Message */}
              {error && (
                <div className="alert alert-error">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="2" fill="none"/>
                    <path d="M8 4v5M8 11v1"/>
                  </svg>
                  {error}
                </div>
              )}

              {/* Success Message with Explorer Link */}
              {lastSignature && (
                <div className="alert alert-success">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="2" fill="none"/>
                    <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="2" fill="none"/>
                  </svg>
                  <div className="alert-content">
                    <span>Transaction sent!</span>
                    <a
                      href={getExplorerUrl('tx', lastSignature)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tx-link"
                    >
                      View on Explorer →
                    </a>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        <span>
          Powered by Lazorkit • Solana {SOLANA_NETWORK === 'mainnet-beta' ? 'Mainnet' : 'Devnet'}
        </span>
      </footer>
    </div>
  );
}
