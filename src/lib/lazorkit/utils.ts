/**
 * Lazorkit Utility Functions
 * ==========================
 * 
 * Helper functions for common operations when working with
 * Lazorkit wallets and Solana transactions.
 */

import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';

// ============================================
// ADDRESS UTILITIES
// ============================================

/**
 * Truncate a Solana address for display
 * 
 * @param address - Full base58 address string
 * @param startChars - Number of characters to show at start (default: 4)
 * @param endChars - Number of characters to show at end (default: 4)
 * @returns Truncated address like "Abc1...xyz9"
 * 
 * @example
 * ```ts
 * truncateAddress('B1VPbPkEasD3YsUKM3F8fhy9N4NiP4k3b9WzUy7EyWbb')
 * // => 'B1VP...yWbb'
 * 
 * truncateAddress('B1VPbPkEasD3YsUKM3F8fhy9N4NiP4k3b9WzUy7EyWbb', 6, 6)
 * // => 'B1VPbP...7EyWbb'
 * ```
 */
export function truncateAddress(
  address: string,
  startChars: number = 4,
  endChars: number = 4
): string {
  if (!address) return '';
  if (address.length <= startChars + endChars + 3) return address;
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}

/**
 * Validate a Solana public key string
 * 
 * @param address - Address string to validate
 * @returns True if valid Solana address, false otherwise
 * 
 * @example
 * ```ts
 * isValidSolanaAddress('B1VPbPkEasD3YsUKM3F8fhy9N4NiP4k3b9WzUy7EyWbb') // true
 * isValidSolanaAddress('not-a-valid-address') // false
 * isValidSolanaAddress('') // false
 * ```
 */
export function isValidSolanaAddress(address: string): boolean {
  if (!address || typeof address !== 'string') return false;
  
  try {
    const pubkey = new PublicKey(address.trim());
    // Check if it's on the ed25519 curve (valid public key)
    return PublicKey.isOnCurve(pubkey.toBytes());
  } catch {
    return false;
  }
}

/**
 * Parse a string to PublicKey safely
 * 
 * @param address - Address string to parse
 * @returns PublicKey instance or null if invalid
 * 
 * @example
 * ```ts
 * const pubkey = parsePublicKey('B1VPbPkEasD3YsUKM3F8fhy9N4NiP4k3b9WzUy7EyWbb');
 * if (pubkey) {
 *   // Use pubkey safely
 * }
 * ```
 */
export function parsePublicKey(address: string): PublicKey | null {
  try {
    return new PublicKey(address.trim());
  } catch {
    return null;
  }
}

// ============================================
// SOL/LAMPORTS UTILITIES
// ============================================

/**
 * Convert SOL to lamports
 * 
 * Solana uses lamports as the smallest unit (like satoshis for Bitcoin).
 * 1 SOL = 1,000,000,000 lamports (1 billion)
 * 
 * @param sol - Amount in SOL
 * @returns Amount in lamports
 * 
 * @example
 * ```ts
 * solToLamports(1)    // => 1000000000
 * solToLamports(0.5)  // => 500000000
 * solToLamports(0.001) // => 1000000
 * ```
 */
export function solToLamports(sol: number): number {
  return Math.floor(sol * LAMPORTS_PER_SOL);
}

/**
 * Convert lamports to SOL
 * 
 * @param lamports - Amount in lamports
 * @returns Amount in SOL
 * 
 * @example
 * ```ts
 * lamportsToSol(1000000000) // => 1
 * lamportsToSol(500000000)  // => 0.5
 * lamportsToSol(1000000)    // => 0.001
 * ```
 */
export function lamportsToSol(lamports: number): number {
  return lamports / LAMPORTS_PER_SOL;
}

/**
 * Format SOL amount for display
 * 
 * @param sol - Amount in SOL
 * @param decimals - Number of decimal places (default: 4)
 * @returns Formatted string like "1.2345 SOL"
 * 
 * @example
 * ```ts
 * formatSol(1.23456789)    // => '1.2346 SOL'
 * formatSol(0.001, 6)      // => '0.001000 SOL'
 * formatSol(null)          // => '— SOL'
 * ```
 */
export function formatSol(sol: number | null, decimals: number = 4): string {
  if (sol === null || sol === undefined) return '— SOL';
  return `${sol.toFixed(decimals)} SOL`;
}

// ============================================
// CLIPBOARD UTILITIES
// ============================================

/**
 * Copy text to clipboard with fallback
 * 
 * Uses the modern Clipboard API with a fallback for older browsers.
 * 
 * @param text - Text to copy
 * @returns Promise that resolves when copy is complete
 * 
 * @example
 * ```ts
 * await copyToClipboard(walletAddress);
 * showToast('Address copied!');
 * ```
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    
    // Fallback for older browsers or non-HTTPS
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    return true;
  } catch (err) {
    console.error('Failed to copy to clipboard:', err);
    return false;
  }
}

// ============================================
// VALIDATION UTILITIES
// ============================================

/**
 * Validate a SOL amount input
 * 
 * @param amount - Amount string from input
 * @returns Validation result with parsed value or error message
 * 
 * @example
 * ```ts
 * const result = validateSolAmount('0.5');
 * if (result.valid) {
 *   sendTransaction(result.value);
 * } else {
 *   showError(result.error);
 * }
 * ```
 */
export function validateSolAmount(amount: string): {
  valid: boolean;
  value: number;
  error?: string;
} {
  const trimmed = amount.trim();
  
  if (!trimmed) {
    return { valid: false, value: 0, error: 'Please enter an amount' };
  }
  
  const parsed = parseFloat(trimmed);
  
  if (isNaN(parsed)) {
    return { valid: false, value: 0, error: 'Invalid number format' };
  }
  
  if (parsed <= 0) {
    return { valid: false, value: 0, error: 'Amount must be greater than 0' };
  }
  
  if (parsed > 1000000) {
    return { valid: false, value: 0, error: 'Amount too large' };
  }
  
  return { valid: true, value: parsed };
}

/**
 * Validate a recipient address input
 * 
 * @param address - Address string from input
 * @returns Validation result with parsed PublicKey or error message
 * 
 * @example
 * ```ts
 * const result = validateRecipient(recipientInput);
 * if (result.valid) {
 *   sendTo(result.pubkey);
 * } else {
 *   showError(result.error);
 * }
 * ```
 */
export function validateRecipient(address: string): {
  valid: boolean;
  pubkey: PublicKey | null;
  error?: string;
} {
  const trimmed = address.trim();
  
  if (!trimmed) {
    return { valid: false, pubkey: null, error: 'Please enter a recipient address' };
  }
  
  const pubkey = parsePublicKey(trimmed);
  
  if (!pubkey) {
    return { valid: false, pubkey: null, error: 'Invalid Solana address' };
  }
  
  return { valid: true, pubkey };
}

