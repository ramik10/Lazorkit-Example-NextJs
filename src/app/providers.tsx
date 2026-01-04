'use client';

/**
 * Lazorkit Providers
 * ==================
 * 
 * This file sets up the Lazorkit wallet provider that enables:
 * 
 * 1. PASSKEY AUTHENTICATION
 *    - Users authenticate with biometrics (fingerprint, Face ID)
 *    - No seed phrases or private keys to manage
 *    - Keys never leave the user's device
 * 
 * 2. SMART WALLET
 *    - Creates a Solana smart wallet for each user
 *    - Wallet is controlled by the user's passkey
 *    - Supports advanced features like gasless transactions
 * 
 * 3. GASLESS TRANSACTIONS
 *    - Users pay fees in USDC instead of SOL
 *    - Enabled by the paymaster service
 *    - Great for onboarding new users who don't have SOL
 * 
 * HOW TO USE:
 * -----------
 * 1. Wrap your app with <Providers> in layout.tsx
 * 2. Use the useWallet hook in any component to access wallet functions
 * 3. Configure via environment variables (see .env.example)
 * 
 * @see https://docs.lazor.sh for full documentation
 */

import { LazorkitProvider, registerLazorkitWallet } from "@lazorkit/wallet";
import { useEffect } from "react";
import { LAZORKIT_CONFIG, CLUSTER_SIMULATION } from "@/lib/lazorkit/config";

/**
 * Lazorkit Provider Component
 * 
 * This component initializes the Lazorkit wallet SDK and provides
 * wallet context to all child components.
 * 
 * CONFIGURATION OPTIONS:
 * ----------------------
 * 
 * rpcUrl (NEXT_PUBLIC_SOLANA_RPC_URL):
 *   The Solana RPC endpoint for blockchain communication.
 *   - Devnet: https://api.devnet.solana.com
 *   - Mainnet: Use a premium RPC (Helius, QuickNode) for production
 * 
 * portalUrl (NEXT_PUBLIC_LAZORKIT_PORTAL_URL):
 *   The Lazorkit authentication portal URL.
 *   - This is where users are redirected for passkey authentication
 *   - Default: https://portal.lazor.sh
 * 
 * paymasterConfig (NEXT_PUBLIC_PAYMASTER_URL):
 *   Configuration for the paymaster service that enables gasless transactions.
 *   - paymasterUrl: The endpoint that wraps transactions with fee payment
 *   - Devnet: https://kora.devnet.lazorkit.com
 *   - Mainnet: Contact Lazorkit team for access
 * 
 * clusterSimulation:
 *   The network used for transaction simulation.
 *   - Options: "devnet" | "mainnet-beta" | "testnet"
 *   - Should match your RPC URL's network
 */
export function Providers({ children }: { children: React.ReactNode }) {
  
  // Buffer polyfill for browser environment
  // Required for @solana/web3.js to work in the browser
  if (typeof window !== 'undefined') {
    window.Buffer = window.Buffer || require('buffer').Buffer;
  }

  /**
   * Register the Lazorkit wallet with the Solana wallet standard
   * 
   * This makes the Lazorkit wallet discoverable by wallet adapter UIs
   * and enables integration with existing Solana dApps.
   * 
   * Called once on component mount.
   */
  useEffect(() => {
    registerLazorkitWallet({
      // RPC URL for blockchain communication
      rpcUrl: LAZORKIT_CONFIG.rpcUrl,
      
      // Portal URL for passkey authentication
      portalUrl: LAZORKIT_CONFIG.portalUrl,
      
      // Paymaster config for gasless transactions
      paymasterConfig: LAZORKIT_CONFIG.paymasterConfig,
      
      // Network for transaction simulation
      // Maps 'mainnet-beta' to 'mainnet' as required by the SDK
      clusterSimulation: CLUSTER_SIMULATION,
    });
  }, []);

  return (
    <LazorkitProvider
      // RPC URL - connects to Solana blockchain
      rpcUrl={LAZORKIT_CONFIG.rpcUrl}
      
      // Portal URL - handles passkey authentication
      portalUrl={LAZORKIT_CONFIG.portalUrl}
      
      // Paymaster - enables gasless transactions (pay fees in USDC)
      paymasterConfig={LAZORKIT_CONFIG.paymasterConfig}
    >
      {children}
    </LazorkitProvider>
  );
}
