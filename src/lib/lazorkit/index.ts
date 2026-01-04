/**
 * Lazorkit Integration Library
 * ============================
 * 
 * This is the main entry point for all Lazorkit-related functionality.
 * Import from here to access config, hooks, and utilities.
 * 
 * @example
 * ```tsx
 * import { 
 *   LAZORKIT_CONFIG,
 *   useLazorkitWallet,
 *   truncateAddress,
 *   solToLamports,
 * } from '@/lib/lazorkit';
 * ```
 */

// Configuration
export {
  SOLANA_RPC_URL,
  SOLANA_NETWORK,
  CLUSTER_SIMULATION,
  LAZORKIT_PORTAL_URL,
  PAYMASTER_URL,
  PAYMASTER_CONFIG,
  APP_NAME,
  DEFAULT_FEE_TOKEN,
  LAZORKIT_CONFIG,
  getExplorerUrl,
} from './config';

// Hooks
export {
  useBalance,
  useSendTransaction,
  useLazorkitWallet,
  type TransactionResult,
  type SendTransactionOptions,
} from './hooks';

// Utilities
export {
  truncateAddress,
  isValidSolanaAddress,
  parsePublicKey,
  solToLamports,
  lamportsToSol,
  formatSol,
  copyToClipboard,
  validateSolAmount,
  validateRecipient,
} from './utils';

