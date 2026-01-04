# Lazorkit Wallet Integration Example

A production-ready example of integrating [Lazorkit] smart wallet into a Next.js application. This demo showcases **passkey-based authentication** and **gasless transactions** on Solana.

## What is Lazorkit?

Lazorkit enables users to interact with Solana using **passkeys** (fingerprint, Face ID) instead of seed phrases. Key features:

- **No Seed Phrases**: Users authenticate with device biometrics
- **Smart Wallets**: Programmable wallets with advanced features
- **Gasless Transactions**: Pay transaction fees in USDC instead of SOL
- **Web Standard**: Built on WebAuthn, works in any modern browser

## Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/ramik10/Lazorkit-Example-NextJs.git
cd lazorkit-example
npm install
```

### 2. Configure Environment

```bash
# Copy the example environment file
cp .env.example .env.local
```

Edit `.env.local` with your configuration (defaults work for devnet):

```env
# Solana RPC URL (devnet for testing)
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com

# Network: devnet | mainnet-beta
NEXT_PUBLIC_SOLANA_NETWORK=devnet

# Lazorkit Portal (passkey authentication)
NEXT_PUBLIC_LAZORKIT_PORTAL_URL=https://portal.lazor.sh

# Paymaster URL (gasless transactions)
NEXT_PUBLIC_PAYMASTER_URL=https://kora.devnet.lazorkit.com
```

### 3. Run Development Server

```bash
npm run dev
```

> **Note**: HTTPS is required for passkeys to work. The dev server runs with `--experimental-https` by default.

Open [https://localhost:3000](https://localhost:3000) to see the demo.

---

## Project Structure

```
lazorkit-example/
├── src/
│   ├── app/
│   │   ├── layout.tsx       # Root layout with Providers
│   │   ├── page.tsx         # Main demo page (documented example)
│   │   ├── providers.tsx    # LazorkitProvider setup
│   │   └── globals.css      # Styling
│   └── lib/
│       └── lazorkit/
│           ├── index.ts     # Main exports
│           ├── config.ts    # Environment-based configuration
│           ├── hooks.ts     # Reusable React hooks
│           └── utils.ts     # Utility functions
├── .env.example             # Environment variable template
└── README.md
```

---

## Configuration Reference

All configuration is done via environment variables. See `.env.example` for the complete list.

### Network Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Solana RPC endpoint | `https://api.devnet.solana.com` |
| `NEXT_PUBLIC_SOLANA_NETWORK` | Network for explorer links | `devnet` |

### Lazorkit Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_LAZORKIT_PORTAL_URL` | Authentication portal | `https://portal.lazor.sh` |
| `NEXT_PUBLIC_PAYMASTER_URL` | Gasless transaction service | `https://kora.devnet.lazorkit.com` |

### App Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_APP_NAME` | App name in UI | `Lazorkit Demo` |
| `NEXT_PUBLIC_DEFAULT_FEE_TOKEN` | Fee token for gasless tx | `USDC` |

---

## Tutorial 1: Creating a Passkey-Based Wallet

This tutorial explains how users create and access their smart wallet using passkeys.

### How Passkey Authentication Works

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Your App      │     │  Lazorkit Portal│     │  User's Device  │
│                 │     │                 │     │                 │
│  1. User clicks │────>│  2. Portal opens│────>│  3. Biometric   │
│     "Connect"   │     │     in popup    │     │     prompt      │
│                 │     │                 │     │                 │
│  6. Wallet      │<────│  5. Returns     │<────│  4. User        │
│     connected!  │     │     public key  │     │     authenticates│
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### Implementation

#### Step 1: Set Up the Provider

Wrap your app with `LazorkitProvider` in your root layout:

```tsx
// src/app/layout.tsx
import { Providers } from "./providers";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

```tsx
// src/app/providers.tsx
'use client';

import { LazorkitProvider, registerLazorkitWallet } from "@lazorkit/wallet";
import { useEffect } from "react";
import { LAZORKIT_CONFIG, CLUSTER_SIMULATION } from "@/lib/lazorkit/config";

export function Providers({ children }) {
  // Buffer polyfill for browser
  if (typeof window !== 'undefined') {
    window.Buffer = window.Buffer || require('buffer').Buffer;
  }

  // Register wallet with Solana wallet standard
  useEffect(() => {
    registerLazorkitWallet({
      rpcUrl: LAZORKIT_CONFIG.rpcUrl,
      portalUrl: LAZORKIT_CONFIG.portalUrl,
      paymasterConfig: LAZORKIT_CONFIG.paymasterConfig,
      clusterSimulation: CLUSTER_SIMULATION,
    });
  }, []);

  return (
    <LazorkitProvider
      rpcUrl={LAZORKIT_CONFIG.rpcUrl}
      portalUrl={LAZORKIT_CONFIG.portalUrl}
      paymasterConfig={LAZORKIT_CONFIG.paymasterConfig}
    >
      {children}
    </LazorkitProvider>
  );
}
```

#### Step 2: Connect the Wallet

Use the `useWallet` hook to connect:

```tsx
'use client';
import { useWallet } from '@lazorkit/wallet';

function ConnectButton() {
  const { connect, disconnect, isConnected, smartWalletPubkey } = useWallet();

  const handleConnect = async () => {
    try {
      // feeMode: 'paymaster' enables gasless transactions
      await connect({ feeMode: 'paymaster' });
    } catch (error) {
      console.error('Connection failed:', error);
    }
  };

  if (isConnected) {
    return (
      <div>
        <p>Connected: {smartWalletPubkey?.toBase58()}</p>
        <button onClick={disconnect}>Disconnect</button>
      </div>
    );
  }

  return <button onClick={handleConnect}>Connect Wallet</button>;
}
```

### What Happens During Connection

1. **First-time users**: Create a new passkey and smart wallet
2. **Returning users**: Authenticate with existing passkey
3. **Cross-device**: Users can access their wallet from any device with their passkey synced (iCloud, Google Password Manager, etc.)

---

## Tutorial 2: Sending Gasless Transactions

This tutorial shows how to send transactions where users pay fees in USDC instead of SOL.

### How Gasless Transactions Work

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Your App      │     │   Paymaster     │     │   Solana        │
│                 │     │                 │     │                 │
│  1. Build tx    │────>│  2. Wrap with   │────>│  4. Execute     │
│     instructions│     │     fee logic   │     │     transaction │
│                 │     │                 │     │                 │
│  5. Get         │<────│  3. User signs  │     │                 │
│     signature   │     │     via passkey │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### Implementation

#### Basic Transaction

```tsx
import { useWallet } from '@lazorkit/wallet';
import { SystemProgram, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';

function SendTransaction() {
  const { signAndSendTransaction, smartWalletPubkey, isConnected } = useWallet();

  const sendSOL = async (recipientAddress: string, amountSOL: number) => {
    if (!isConnected || !smartWalletPubkey) {
      throw new Error('Wallet not connected');
    }

    const recipient = new PublicKey(recipientAddress);

    const signature = await signAndSendTransaction({
      instructions: [
        SystemProgram.transfer({
          fromPubkey: smartWalletPubkey,
          toPubkey: recipient,
          lamports: amountSOL * LAMPORTS_PER_SOL,
        }),
      ],
      // This enables gasless transactions!
      // User pays fees in USDC, not SOL
      transactionOptions: {
        feeToken: 'USDC',
      },
    });

    console.log('Transaction sent:', signature);
    return signature;
  };

  // ... render UI
}
```

#### Using the Custom Hook

For cleaner code, use the provided `useSendTransaction` hook:

```tsx
import { useSendTransaction } from '@/lib/lazorkit';
import { SystemProgram } from '@solana/web3.js';

function SendButton() {
  const { sendTransaction, isLoading, lastSignature, error } = useSendTransaction();
  const { smartWalletPubkey } = useWallet();

  const handleSend = async () => {
    const result = await sendTransaction({
      instructions: [
        SystemProgram.transfer({
          fromPubkey: smartWalletPubkey!,
          toPubkey: new PublicKey('recipient-address'),
          lamports: 0.1 * LAMPORTS_PER_SOL,
        }),
      ],
      feeToken: 'USDC', // Gasless!
    });

    if (result.success) {
      console.log('Sent!', result.signature);
    }
  };

  return (
    <button onClick={handleSend} disabled={isLoading}>
      {isLoading ? 'Sending...' : 'Send 0.1 SOL'}
    </button>
  );
}
```

### Fee Token Options

| Token | Description |
|-------|-------------|
| `USDC` | Pay fees in USDC (gasless for user) |
| `SOL` | Pay fees in SOL (standard) |

---

## Utility Functions

The `src/lib/lazorkit/utils.ts` file provides helpful utilities:

```tsx
import {
  truncateAddress,      // 'B1VP...yWbb'
  isValidSolanaAddress, // true/false
  parsePublicKey,       // PublicKey or null
  solToLamports,        // 1 SOL → 1000000000
  lamportsToSol,        // 1000000000 → 1 SOL
  formatSol,            // '1.2345 SOL'
  copyToClipboard,      // Copy with fallback
  validateSolAmount,    // { valid, value, error }
  validateRecipient,    // { valid, pubkey, error }
} from '@/lib/lazorkit';
```

---

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Self-Hosted

```bash
npm run build
npm run start
```

> **Important**: Ensure your domain uses HTTPS. Passkeys require a secure context.

---

## Switching to Mainnet

1. Update environment variables:

```env
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
NEXT_PUBLIC_PAYMASTER_URL=<mainnet-paymaster-url>
```

2. Use a production RPC provider (Helius, QuickNode, etc.) for reliability
3. Contact Lazorkit team for mainnet paymaster access

---

## Troubleshooting

### "Passkey not working"

- Ensure you're using HTTPS (required for WebAuthn)
- Check browser compatibility (Chrome, Safari, Firefox all supported)
- Try clearing browser data and re-registering

### "Transaction failed"

- Check wallet has sufficient balance (SOL for transfers, USDC for fees)
- Verify recipient address is valid
- Check RPC endpoint is responsive

### "Balance not updating"

- Click the refresh button
- Balance uses 'confirmed' commitment for accuracy
- Devnet RPC may have delays

---

## Resources

- [Lazorkit Documentation](https://docs.lazorkit.com)
- [WebAuthn Guide](https://webauthn.guide/)


