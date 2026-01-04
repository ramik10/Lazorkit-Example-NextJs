/**
 * Lazorkit Configuration
 * ======================
 * 
 * Centralized configuration for the Lazorkit wallet integration.
 * All values are loaded from environment variables for easy customization.
 * 
 * @see .env.example for all available configuration options
 */

// ============================================
// NETWORK CONFIGURATION
// ============================================

/**
 * Solana RPC URL
 * 
 * The JSON-RPC endpoint used to communicate with the Solana blockchain.
 * This is used for:
 * - Fetching account balances
 * - Sending transactions
 * - Reading on-chain data
 * 
 * Common values:
 * - Devnet: https://api.devnet.solana.com
 * - Mainnet: https://api.mainnet-beta.solana.com
 * - Custom RPC (Helius, QuickNode, etc.) for production
 */
export const SOLANA_RPC_URL = 
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';

/**
 * Solana Network/Cluster
 * 
 * Used for:
 * - Generating correct Solana Explorer links
 * - Transaction simulation context
 * - Network-specific configurations
 * 
 * Options: 'devnet' | 'mainnet-beta' | 'testnet'
 */
export const SOLANA_NETWORK = 
  (process.env.NEXT_PUBLIC_SOLANA_NETWORK as 'devnet' | 'mainnet-beta' | 'testnet') || 'devnet';

/**
 * Cluster Simulation Network
 * 
 * Used by Lazorkit for transaction simulation.
 * Maps 'mainnet-beta' to 'mainnet' as required by the SDK.
 */
export const CLUSTER_SIMULATION: 'devnet' | 'mainnet' = 
  SOLANA_NETWORK === 'mainnet-beta' ? 'mainnet' : 'devnet';

// ============================================
// LAZORKIT CONFIGURATION
// ============================================

/**
 * Lazorkit Portal URL
 * 
 * The authentication portal where users create/access their smart wallet.
 * 
 * How it works:
 * 1. User clicks "Connect Wallet"
 * 2. A popup opens to the portal URL
 * 3. User authenticates via passkey (fingerprint, Face ID, etc.)
 * 4. Portal returns the smart wallet public key to your app
 * 
 * The portal handles all the complexity of:
 * - Passkey registration/authentication
 * - Smart wallet creation on Solana
 * - Secure key management (keys never leave the device)
 */
export const LAZORKIT_PORTAL_URL = 
  process.env.NEXT_PUBLIC_LAZORKIT_PORTAL_URL || 'https://portal.lazor.sh';

// ============================================
// PAYMASTER CONFIGURATION
// ============================================

/**
 * Paymaster URL
 * 
 * The service that enables gasless transactions. Instead of paying
 * transaction fees in SOL, users can pay in USDC (or have fees sponsored).
 * 
 * How gasless transactions work:
 * 1. Your app builds a transaction
 * 2. Transaction is sent to the paymaster
 * 3. Paymaster wraps it with fee payment logic
 * 4. User signs with their passkey
 * 5. Paymaster submits to the network
 * 
 * Benefits:
 * - Users don't need SOL for gas fees
 * - Better UX for new users (no need to acquire SOL first)
 * - Can sponsor fees for users (coming soon)
 * 
 * Endpoints:
 * - Devnet: https://kora.devnet.lazorkit.com
 * - Mainnet: Contact Lazorkit team
 */
export const PAYMASTER_URL = 
  process.env.NEXT_PUBLIC_PAYMASTER_URL || 'https://kora.devnet.lazorkit.com';

/**
 * Paymaster Configuration Object
 * 
 * This is passed to the LazorkitProvider and registerLazorkitWallet.
 * Currently only requires the paymaster URL, but can be extended
 * for additional paymaster features.
 */
export const PAYMASTER_CONFIG = {
  paymasterUrl: PAYMASTER_URL,
};

// ============================================
// APP CONFIGURATION
// ============================================

/**
 * Application Name
 * Displayed in the UI header and metadata.
 */
export const APP_NAME = 
  process.env.NEXT_PUBLIC_APP_NAME || 'Lazorkit Demo';

/**
 * Default Fee Token
 * 
 * The token used to pay for transaction fees when using gasless mode.
 * Options: 'USDC' | 'SOL'
 * 
 * Note: When using 'USDC', the paymaster converts the fee automatically.
 */
export const DEFAULT_FEE_TOKEN = 
  (process.env.NEXT_PUBLIC_DEFAULT_FEE_TOKEN as 'USDC' | 'SOL') || 'USDC';

// ============================================
// DERIVED CONFIGURATION
// ============================================

/**
 * Complete Lazorkit Configuration Object
 * 
 * Use this to pass all config to LazorkitProvider in one object.
 * 
 * @example
 * ```tsx
 * import { LAZORKIT_CONFIG } from '@/lib/lazorkit/config';
 * 
 * <LazorkitProvider
 *   rpcUrl={LAZORKIT_CONFIG.rpcUrl}
 *   portalUrl={LAZORKIT_CONFIG.portalUrl}
 *   paymasterConfig={LAZORKIT_CONFIG.paymasterConfig}
 * >
 *   {children}
 * </LazorkitProvider>
 * ```
 */
export const LAZORKIT_CONFIG = {
  rpcUrl: SOLANA_RPC_URL,
  portalUrl: LAZORKIT_PORTAL_URL,
  paymasterConfig: PAYMASTER_CONFIG,
  network: SOLANA_NETWORK,
  appName: APP_NAME,
  defaultFeeToken: DEFAULT_FEE_TOKEN,
} as const;

/**
 * Get Solana Explorer URL
 * 
 * Generates the correct explorer URL based on the configured network.
 * 
 * @param type - The type of resource ('tx' for transaction, 'address' for account)
 * @param value - The transaction signature or account address
 * @returns Full explorer URL
 * 
 * @example
 * ```ts
 * getExplorerUrl('tx', 'abc123...') // => 'https://explorer.solana.com/tx/abc123...?cluster=devnet'
 * getExplorerUrl('address', 'xyz789...') // => 'https://explorer.solana.com/address/xyz789...?cluster=devnet'
 * ```
 */
export function getExplorerUrl(type: 'tx' | 'address', value: string): string {
  const baseUrl = 'https://explorer.solana.com';
  const cluster = SOLANA_NETWORK === 'mainnet-beta' ? '' : `?cluster=${SOLANA_NETWORK}`;
  return `${baseUrl}/${type}/${value}${cluster}`;
}

