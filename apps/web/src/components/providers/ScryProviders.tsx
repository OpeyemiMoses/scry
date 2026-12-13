'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import bs58 from 'bs58';
import { Connection, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
import { PrivyProvider, usePrivy } from '@privy-io/react-auth';
import {
  toSolanaWalletConnectors,
  useCreateWallet,
  useExportWallet,
  useSignAndSendTransaction,
  useWallets,
} from '@privy-io/react-auth/solana';
import { ThemeProvider, useScryTheme } from '@/components/providers/ThemeProvider';
import { DarkAtmosphere } from '@/components/DarkAtmosphere';
import { clientApiFetch, getStoredToken, setStoredToken } from '@/lib/client-api';
import { SOLANA_NETWORK } from '@/lib/api';

export interface ScryUser {
  id: string;
  email?: string | null;
  role: string;
  handle?: string | null;
  displayName?: string | null;
  profile?: {
    handle?: string;
    displayName?: string;
    bio?: string | null;
  } | null;
  wallets?: Array<{
    id: string;
    address: string;
    network: string;
    isPrimary: boolean;
  }>;
}

interface ScryAuthContextValue {
  user: ScryUser | null;
  firstName: string;
  email: string | null;
  loading: boolean;
  ready: boolean;
  authenticated: boolean;
  guestMode: boolean;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  syncing: boolean;
  syncError: string | null;
  walletAddress: string | null;
  embeddedWalletAddress: string | null;
  hasEmbeddedSolanaWallet: boolean;
  walletName: string | null;
  solBalance: number | null;
  solBalanceLoading: boolean;
  hasEnoughGas: boolean;
  refreshSolBalance: () => Promise<number | null>;
  requestDevnetGas: () => Promise<{ ok: boolean; message: string; balanceSol?: number }>;
  loginWithPrivy: () => void;
  openAuthModal: (tab?: 'wallet' | 'login' | 'register') => void;
  closeAuthModal: () => void;
  refreshUser: () => Promise<void>;
  createDedicatedWallet: () => Promise<string | null>;
  exportSolanaWallet: () => Promise<void>;
  signAndSendSerializedTx: (base64Tx: string) => Promise<string>;
  logout: () => Promise<void>;
}

const ScryAuthContext = createContext<ScryAuthContextValue | null>(null);

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || '';
const SOLANA_RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const SOLANA_WS_RPC = SOLANA_RPC.startsWith('https://')
  ? SOLANA_RPC.replace('https://', 'wss://')
  : SOLANA_RPC.startsWith('http://')
    ? SOLANA_RPC.replace('http://', 'ws://')
    : 'wss://api.devnet.solana.com';
const SOLANA_CHAIN_ID =
  SOLANA_NETWORK === 'mainnet-beta' ? 'solana:mainnet' : 'solana:devnet';
export const MIN_GAS_SOL = 0.005;

const solanaConnectors = toSolanaWalletConnectors({
  shouldAutoConnect: true,
});

function extractFirstName(
  googleName?: string | null,
  fallbackDisplay?: string | null,
  email?: string | null
): string {
  if (googleName && googleName.trim()) {
    const first = googleName.trim().split(/\s+/)[0] || googleName.trim();
    return first.charAt(0).toUpperCase() + first.slice(1);
  }
  if (fallbackDisplay && fallbackDisplay.trim() && !fallbackDisplay.startsWith('Researcher')) {
    const first = fallbackDisplay.trim().split(/\s+/)[0] || fallbackDisplay.trim();
    return first.charAt(0).toUpperCase() + first.slice(1);
  }
  if (email && email.includes('@')) {
    const local = email.split('@')[0] || '';
    const token = local.split(/[._+\-\d]+/).filter(Boolean)[0] || local;
    if (token.length >= 2) {
      return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
    }
  }
  return 'Researcher';
}

function ScryPrivyAuthBridge({ children }: { children: ReactNode }) {
  const {
    ready,
    authenticated,
    user: privyUser,
    login,
    logout: privyLogout,
    getAccessToken,
  } = usePrivy();
  const { wallets: solanaWallets, ready: walletsReady } = useWallets();
  const { createWallet } = useCreateWallet();
  const { exportWallet } = useExportWallet();
  const { signAndSendTransaction } = useSignAndSendTransaction();

  const pathname = usePathname();
  const [scryUser, setScryUser] = useState<ScryUser | null>(null);
  const [backendFirstName, setBackendFirstName] = useState<string | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [solBalanceLoading, setSolBalanceLoading] = useState(false);
  const lastSyncKeyRef = useRef<string | null>(null);
  const autoCreateAttemptedRef = useRef(false);

  // Reset guest mode whenever user leaves /app so clicking "Open App" always shows the sign-in screen
  useEffect(() => {
    if (pathname && !pathname.startsWith('/app')) {
      setGuestMode(false);
    }
  }, [pathname]);

  const enterGuestMode = useCallback(() => {
    setGuestMode(true);
  }, []);

  const exitGuestMode = useCallback(() => {
    setGuestMode(false);
  }, []);

  const privyEmail = useMemo(() => {
    return privyUser?.email?.address || privyUser?.google?.email || null;
  }, [privyUser]);

  const embeddedWalletAddress = useMemo(() => {
    const linked = (privyUser?.linkedAccounts || []) as Array<{
      type?: string;
      address?: string;
      chainType?: string;
      walletClientType?: string;
    }>;
    const found = linked.find(
      (account) =>
        account.type === 'wallet' &&
        account.chainType === 'solana' &&
        account.walletClientType === 'privy' &&
        Boolean(account.address)
    );
    return found?.address || null;
  }, [privyUser]);

  const linkedSolanaAddress = useMemo(() => {
    if (embeddedWalletAddress) return embeddedWalletAddress;
    if (solanaWallets[0]?.address) return solanaWallets[0].address;
    const linked = (privyUser?.linkedAccounts || []) as Array<{
      type?: string;
      address?: string;
      chainType?: string;
    }>;
    const found = linked.find(
      (account) => account.type === 'wallet' && account.chainType === 'solana' && Boolean(account.address)
    );
    return found?.address || scryUser?.wallets?.[0]?.address || null;
  }, [embeddedWalletAddress, solanaWallets, privyUser, scryUser]);

  const activeSolanaWallet = useMemo(() => {
    if (embeddedWalletAddress) {
      const match = solanaWallets.find((w) => w.address === embeddedWalletAddress);
      if (match) return match;
    }
    return solanaWallets[0] || null;
  }, [embeddedWalletAddress, solanaWallets]);

  const syncWithBackend = useCallback(async () => {
    if (!ready || !authenticated) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        setSyncError('Unable to retrieve authentication token. Please sign in again.');
        return;
      }
      const res = await clientApiFetch<{
        token: string;
        walletAddress: string | null;
        firstName: string;
        user: ScryUser;
      }>('/api/v1/auth/privy/sync', {
        method: 'POST',
        body: JSON.stringify({
          accessToken,
          walletAddress: linkedSolanaAddress || undefined,
        }),
      });
      if (res.ok && res.data?.token) {
        setStoredToken(res.data.token);
        setScryUser(res.data.user);
        setBackendFirstName(res.data.firstName);
      } else {
        setSyncError(res.error?.message || 'Unable to sync your Scry account right now.');
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Account sync failed.');
    } finally {
      setSyncing(false);
    }
  }, [ready, authenticated, getAccessToken, linkedSolanaAddress]);

  // Ensure every authenticated user receives a dedicated Solana embedded wallet if not already created
  useEffect(() => {
    if (!ready || !authenticated || !walletsReady) return;
    if (embeddedWalletAddress) {
      autoCreateAttemptedRef.current = false;
      return;
    }
    if (autoCreateAttemptedRef.current) return;
    autoCreateAttemptedRef.current = true;
    void createWallet().catch(() => {
      // Wallet may already exist or user dismissed creation prompt; user can still create from Settings.
    });
  }, [ready, authenticated, walletsReady, embeddedWalletAddress, createWallet]);

  // Sync Privy identity and wallet globally with Scry backend
  useEffect(() => {
    if (!ready) return;
    if (!authenticated) {
      lastSyncKeyRef.current = null;
      autoCreateAttemptedRef.current = false;
      setScryUser(null);
      setBackendFirstName(null);
      setSyncError(null);
      if (getStoredToken()) {
        setStoredToken(null);
      }
      return;
    }

    const syncKey = `${privyUser?.id || 'anon'}:${linkedSolanaAddress || 'pending'}:${privyEmail || ''}:${privyUser?.google?.name || ''}`;
    if (guestMode) {
      exitGuestMode();
    }
    if (lastSyncKeyRef.current === syncKey && scryUser && getStoredToken()) {
      return;
    }
    lastSyncKeyRef.current = syncKey;
    void syncWithBackend();
  }, [ready, authenticated, privyUser?.id, privyUser?.google?.name, linkedSolanaAddress, privyEmail, scryUser, guestMode, exitGuestMode, syncWithBackend]);

  const refreshUser = useCallback(async () => {
    if (!authenticated) {
      setScryUser(null);
      return;
    }
    const token = getStoredToken();
    if (!token) {
      await syncWithBackend();
      return;
    }
    const res = await clientApiFetch<ScryUser>('/api/v1/auth/me');
    if (res.ok && res.data) {
      setScryUser(res.data);
    } else {
      await syncWithBackend();
    }
  }, [authenticated, syncWithBackend]);

  const loginWithPrivy = useCallback(() => {
    if (!ready) return;
    login();
  }, [ready, login]);

  const openAuthModal = useCallback(() => {
    if (!ready) return;
    login();
  }, [ready, login]);

  const closeAuthModal = useCallback(() => {
    // Privy manages its own modal lifecycle.
  }, []);

  const createDedicatedWallet = useCallback(async (): Promise<string | null> => {
    if (!authenticated) return null;
    const result = await createWallet();
    const addr = result?.wallet?.address || null;
    lastSyncKeyRef.current = null;
    await syncWithBackend();
    return addr;
  }, [authenticated, createWallet, syncWithBackend]);

  const exportSolanaWallet = useCallback(async () => {
    if (!authenticated) {
      throw new Error('Sign in to export your dedicated Solana wallet.');
    }
    if (embeddedWalletAddress) {
      await exportWallet({ address: embeddedWalletAddress });
    } else {
      await exportWallet();
    }
  }, [authenticated, embeddedWalletAddress, exportWallet]);

  const refreshSolBalance = useCallback(async (): Promise<number | null> => {
    if (!linkedSolanaAddress) {
      setSolBalance(null);
      return null;
    }
    setSolBalanceLoading(true);
    try {
      const connection = new Connection(SOLANA_RPC, 'confirmed');
      const lamports = await connection.getBalance(new PublicKey(linkedSolanaAddress), 'confirmed');
      const sol = lamports / LAMPORTS_PER_SOL;
      setSolBalance(sol);
      return sol;
    } catch {
      return null;
    } finally {
      setSolBalanceLoading(false);
    }
  }, [linkedSolanaAddress]);

  useEffect(() => {
    if (!authenticated || !linkedSolanaAddress) {
      setSolBalance(null);
      return;
    }
    void refreshSolBalance();
  }, [authenticated, linkedSolanaAddress, refreshSolBalance]);

  const requestDevnetGas = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
    balanceSol?: number;
  }> => {
    if (!authenticated || !linkedSolanaAddress) {
      return { ok: false, message: 'Sign in with Privy first to fund your wallet.' };
    }
    const res = await clientApiFetch<{
      funded: boolean;
      balanceSol?: number;
      message?: string;
    }>('/api/v1/auth/wallet/devnet-fund', {
      method: 'POST',
      body: JSON.stringify({ walletAddress: linkedSolanaAddress }),
    });
    if (res.ok && res.data) {
      if (typeof res.data.balanceSol === 'number') {
        setSolBalance(res.data.balanceSol);
      } else {
        await refreshSolBalance();
      }
      return {
        ok: true,
        message: res.data.message || 'Devnet SOL added to your wallet.',
        balanceSol: res.data.balanceSol,
      };
    }
    return {
      ok: false,
      message: res.error?.message || 'Unable to add Devnet SOL right now.',
    };
  }, [authenticated, linkedSolanaAddress, refreshSolBalance]);

  const signAndSendSerializedTx = useCallback(
    async (base64Tx: string): Promise<string> => {
      if (!authenticated) {
        throw new Error('Sign in with Privy first to approve this Solana transaction.');
      }
      const wallet = activeSolanaWallet;
      if (!wallet) {
        throw new Error(
          'Your Solana wallet is initializing. Wait a moment or open Settings to inspect your wallet.'
        );
      }

      // Check live SOL balance for gas & account rent BEFORE opening the signing prompt
      const connection = new Connection(SOLANA_RPC, 'confirmed');
      try {
        const lamports = await connection.getBalance(new PublicKey(wallet.address), 'confirmed');
        const currentSol = lamports / LAMPORTS_PER_SOL;
        setSolBalance(currentSol);
        if (currentSol < MIN_GAS_SOL) {
          throw new Error(
            `Not enough SOL for network fees. Your wallet currently holds ${currentSol.toFixed(4)} SOL, and at least ${MIN_GAS_SOL} SOL is needed to publish and anchor a record on Solana ${SOLANA_NETWORK}.`
          );
        }
      } catch (balErr) {
        if (balErr instanceof Error && balErr.message.startsWith('Not enough SOL')) {
          throw balErr;
        }
        // If balance RPC temporarily hiccups, continue to simulation and catch gas errors cleanly below
      }

      const raw = Uint8Array.from(atob(base64Tx), (c) => c.charCodeAt(0));
      try {
        const { signature } = await signAndSendTransaction({
          transaction: raw,
          wallet,
          chain: SOLANA_CHAIN_ID,
        });
        const sigBase58 = bs58.encode(signature);
        try {
          await connection.confirmTransaction(sigBase58, 'confirmed');
        } catch {
          // Return the broadcasted signature even if confirmation polling times out
        }
        void refreshSolBalance();
        return sigBase58;
      } catch (txErr) {
        const msg = txErr instanceof Error ? txErr.message : String(txErr || '');
        const lower = msg.toLowerCase();
        if (
          lower.includes('insufficient') ||
          lower.includes('no record of a prior credit') ||
          lower.includes('0x1') ||
          lower.includes('not enough sol') ||
          lower.includes('lamports')
        ) {
          void refreshSolBalance();
          throw new Error(
            `Not enough SOL for network fees and storage rent. Add at least ${MIN_GAS_SOL} SOL to your wallet before signing.`
          );
        }
        throw txErr;
      }
    },
    [authenticated, activeSolanaWallet, signAndSendTransaction, refreshSolBalance]
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await clientApiFetch('/api/v1/auth/logout', { method: 'POST' });
      }
    } catch {
      // Continue clearing local and Privy sessions
    }
    lastSyncKeyRef.current = null;
    autoCreateAttemptedRef.current = false;
    exitGuestMode();
    setStoredToken(null);
    setScryUser(null);
    setBackendFirstName(null);
    setSyncError(null);
    await privyLogout();
  }, [privyLogout, exitGuestMode]);

  const resolvedEmail = privyEmail || scryUser?.email || null;
  const resolvedFirstName = useMemo(() => {
    if (privyUser?.google?.name) {
      return extractFirstName(privyUser.google.name, null, resolvedEmail);
    }
    if (backendFirstName && !backendFirstName.startsWith('Researcher')) {
      return backendFirstName;
    }
    return extractFirstName(
      null,
      scryUser?.profile?.displayName || scryUser?.displayName,
      resolvedEmail
    );
  }, [privyUser?.google?.name, backendFirstName, scryUser?.profile?.displayName, scryUser?.displayName, resolvedEmail]);

  const loading = !ready || (authenticated && syncing && !scryUser);

  const value = useMemo<ScryAuthContextValue>(
    () => ({
      user: scryUser,
      firstName: resolvedFirstName,
      email: resolvedEmail,
      loading,
      ready,
      authenticated,
      guestMode,
      enterGuestMode,
      exitGuestMode,
      syncing,
      syncError,
      walletAddress: linkedSolanaAddress,
      embeddedWalletAddress,
      hasEmbeddedSolanaWallet: Boolean(embeddedWalletAddress),
      walletName: embeddedWalletAddress
        ? 'Privy Solana Wallet'
        : activeSolanaWallet?.standardWallet?.name || (linkedSolanaAddress ? 'Solana Wallet' : null),
      solBalance,
      solBalanceLoading,
      hasEnoughGas: solBalance === null ? true : solBalance >= MIN_GAS_SOL,
      refreshSolBalance,
      requestDevnetGas,
      loginWithPrivy,
      openAuthModal,
      closeAuthModal,
      refreshUser,
      createDedicatedWallet,
      exportSolanaWallet,
      signAndSendSerializedTx,
      logout,
    }),
    [
      scryUser,
      resolvedFirstName,
      resolvedEmail,
      loading,
      ready,
      authenticated,
      guestMode,
      enterGuestMode,
      exitGuestMode,
      syncing,
      syncError,
      linkedSolanaAddress,
      embeddedWalletAddress,
      activeSolanaWallet,
      solBalance,
      solBalanceLoading,
      refreshSolBalance,
      requestDevnetGas,
      loginWithPrivy,
      openAuthModal,
      closeAuthModal,
      refreshUser,
      createDedicatedWallet,
      exportSolanaWallet,
      signAndSendSerializedTx,
      logout,
    ]
  );

  return <ScryAuthContext.Provider value={value}>{children}</ScryAuthContext.Provider>;
}

function FallbackUnconfiguredAuth({ children }: { children: ReactNode }) {
  const value = useMemo<ScryAuthContextValue>(
    () => ({
      user: null,
      firstName: 'Researcher',
      email: null,
      loading: false,
      ready: true,
      authenticated: false,
      guestMode: false,
      enterGuestMode: () => undefined,
      exitGuestMode: () => undefined,
      syncing: false,
      syncError: 'Privy App ID is not configured.',
      walletAddress: null,
      embeddedWalletAddress: null,
      hasEmbeddedSolanaWallet: false,
      walletName: null,
      solBalance: null,
      solBalanceLoading: false,
      hasEnoughGas: false,
      refreshSolBalance: async () => null,
      requestDevnetGas: async () => ({ ok: false, message: 'Privy is not configured.' }),
      loginWithPrivy: () => undefined,
      openAuthModal: () => undefined,
      closeAuthModal: () => undefined,
      refreshUser: async () => undefined,
      createDedicatedWallet: async () => null,
      exportSolanaWallet: async () => {
        throw new Error('Privy is not configured.');
      },
      signAndSendSerializedTx: async () => {
        throw new Error('Privy is not configured.');
      },
      logout: async () => undefined,
    }),
    []
  );

  return <ScryAuthContext.Provider value={value}>{children}</ScryAuthContext.Provider>;
}

function PrivyThemeWrapper({ children }: { children: ReactNode }) {
  const { isDark } = useScryTheme();

  const solanaRpcs = useMemo(
    () => ({
      'solana:devnet': {
        rpc: createSolanaRpc(SOLANA_RPC),
        rpcSubscriptions: createSolanaRpcSubscriptions(SOLANA_WS_RPC),
        blockExplorerUrl: 'https://explorer.solana.com/?cluster=devnet',
      },
      'solana:mainnet': {
        rpc: createSolanaRpc('https://api.mainnet-beta.solana.com'),
        rpcSubscriptions: createSolanaRpcSubscriptions('wss://api.mainnet-beta.solana.com'),
        blockExplorerUrl: 'https://explorer.solana.com',
      },
    }),
    []
  );

  if (!PRIVY_APP_ID) {
    return <FallbackUnconfiguredAuth>{children}</FallbackUnconfiguredAuth>;
  }

  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        loginMethods: ['email', 'google', 'wallet'],
        appearance: {
          theme: isDark ? 'dark' : 'light',
          accentColor: '#16A34A',
          walletChainType: 'solana-only',
          showWalletLoginFirst: false,
          landingHeader: 'Sign in to Scry',
          loginMessage:
            'Sign in with Email, Google, or a Solana wallet. Scry creates a dedicated Solana wallet for your account.',
        },
        embeddedWallets: {
          solana: {
            createOnLogin: 'all-users',
          },
          showWalletUIs: true,
        },
        externalWallets: {
          solana: {
            connectors: solanaConnectors,
          },
        },
        solana: {
          rpcs: solanaRpcs,
        },
      }}
    >
      <ScryPrivyAuthBridge>{children}</ScryPrivyAuthBridge>
    </PrivyProvider>
  );
}

export function ScryProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <PrivyThemeWrapper>
        <DarkAtmosphere />
        {children}
      </PrivyThemeWrapper>
    </ThemeProvider>
  );
}

export function useScryAuth() {
  const ctx = useContext(ScryAuthContext);
  if (!ctx) {
    throw new Error('useScryAuth must be used inside ScryProviders');
  }
  return ctx;
}
