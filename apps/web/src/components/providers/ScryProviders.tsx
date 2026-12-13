'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import bs58 from 'bs58';
import { Connection, Transaction } from '@solana/web3.js';
import { Check, LogOut, ShieldCheck, Wallet, X } from 'lucide-react';
import { ScryLogo, ScryMascot } from '@scry/ui';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { DarkAtmosphere } from '@/components/DarkAtmosphere';
import { clientApiFetch, getStoredToken, setStoredToken } from '@/lib/client-api';
import { ScryButton } from '@/components/ScryButton';
import { shortHash, SOLANA_NETWORK } from '@/lib/api';

interface InjectedSolanaProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  isBackpack?: boolean;
  publicKey?: { toBase58(): string };
  connect: () => Promise<{ publicKey?: { toBase58(): string } }>;
  disconnect?: () => Promise<void>;
  signMessage?: (message: Uint8Array, encoding?: string) => Promise<{ signature: Uint8Array } | Uint8Array>;
  signAndSendTransaction?: (tx: Transaction) => Promise<{ signature: string } | string>;
  signTransaction?: (tx: Transaction) => Promise<Transaction>;
}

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
  loading: boolean;
  walletAddress: string | null;
  walletName: string | null;
  availableWallets: Array<{ name: string; provider: InjectedSolanaProvider }>;
  openAuthModal: (tab?: 'wallet' | 'login' | 'register') => void;
  closeAuthModal: () => void;
  refreshUser: () => Promise<void>;
  connectWalletAndSignIn: (providerName?: string) => Promise<boolean>;
  disconnectWallet: () => Promise<void>;
  signAndSendSerializedTx: (base64Tx: string) => Promise<string>;
  logout: () => Promise<void>;
}

const ScryAuthContext = createContext<ScryAuthContextValue | null>(null);

const SOLANA_RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';

function detectInjectedWallets(): Array<{ name: string; provider: InjectedSolanaProvider }> {
  if (typeof window === 'undefined') return [];
  const win = window as unknown as {
    phantom?: { solana?: InjectedSolanaProvider };
    solflare?: InjectedSolanaProvider;
    backpack?: { solana?: InjectedSolanaProvider } & InjectedSolanaProvider;
    solana?: InjectedSolanaProvider;
  };
  const found: Array<{ name: string; provider: InjectedSolanaProvider }> = [];
  if (win.phantom?.solana) found.push({ name: 'Phantom', provider: win.phantom.solana });
  if (win.solflare) found.push({ name: 'Solflare', provider: win.solflare });
  if (win.backpack?.solana) found.push({ name: 'Backpack', provider: win.backpack.solana });
  if (win.solana && !found.some((w) => w.provider === win.solana)) {
    const label = win.solana.isPhantom
      ? 'Phantom'
      : win.solana.isSolflare
        ? 'Solflare'
        : 'Solana Wallet';
    found.push({ name: label, provider: win.solana });
  }
  return found;
}

export function ScryProviders({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ScryUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [activeProvider, setActiveProvider] = useState<InjectedSolanaProvider | null>(null);
  const [availableWallets, setAvailableWallets] = useState<
    Array<{ name: string; provider: InjectedSolanaProvider }>
  >([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'wallet' | 'login' | 'register'>('wallet');
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Email auth form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    const res = await clientApiFetch<ScryUser>('/api/v1/auth/me');
    if (res.ok && res.data) {
      setUser(res.data);
      const primaryWallet = res.data.wallets?.[0]?.address || null;
      if (primaryWallet && !walletAddress) {
        setWalletAddress(primaryWallet);
      }
    } else {
      setStoredToken(null);
      setUser(null);
    }
    setLoading(false);
  }, [walletAddress]);

  useEffect(() => {
    setAvailableWallets(detectInjectedWallets());
    void refreshUser();
  }, [refreshUser]);

  const openAuthModal = useCallback((tab: 'wallet' | 'login' | 'register' = 'wallet') => {
    setAuthError(null);
    setAvailableWallets(detectInjectedWallets());
    setModalTab(tab);
    setModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setModalOpen(false);
    setAuthError(null);
  }, []);

  const connectWalletAndSignIn = useCallback(
    async (providerName?: string): Promise<boolean> => {
      setAuthError(null);
      setBusy(true);
      try {
        const list = detectInjectedWallets();
        setAvailableWallets(list);
        const chosen = providerName
          ? list.find((w) => w.name === providerName) || list[0]
          : list[0];

        if (!chosen) {
          setAuthError(
            'No Solana wallet extension detected. Install Phantom, Solflare, or Backpack, or sign in with email.'
          );
          return false;
        }

        const connected = await chosen.provider.connect();
        const pubkey =
          connected?.publicKey?.toBase58() || chosen.provider.publicKey?.toBase58();
        if (!pubkey) {
          setAuthError('Wallet connected without returning a public key.');
          return false;
        }

        setActiveProvider(chosen.provider);
        setWalletName(chosen.name);
        setWalletAddress(pubkey);

        // Request nonce from live Scry API
        const nonceRes = await clientApiFetch<{ nonce: string; message: string }>(
          '/api/v1/auth/wallet/nonce',
          {
            method: 'POST',
            body: JSON.stringify({ walletAddress: pubkey, network: SOLANA_NETWORK }),
          }
        );

        if (!nonceRes.ok || !nonceRes.data) {
          setAuthError(nonceRes.error?.message || 'Failed to obtain authentication nonce.');
          return false;
        }

        if (!chosen.provider.signMessage) {
          setAuthError('Connected wallet does not support message signing.');
          return false;
        }

        const encoded = new TextEncoder().encode(nonceRes.data.message);
        const signed = await chosen.provider.signMessage(encoded, 'utf8');
        const sigBytes = signed instanceof Uint8Array ? signed : signed.signature;
        const signatureBase58 = bs58.encode(sigBytes);

        const verifyRes = await clientApiFetch<{ token: string; user: ScryUser }>(
          '/api/v1/auth/wallet/verify',
          {
            method: 'POST',
            body: JSON.stringify({
              walletAddress: pubkey,
              signature: signatureBase58,
              nonce: nonceRes.data.nonce,
              network: SOLANA_NETWORK,
            }),
          }
        );

        if (!verifyRes.ok || !verifyRes.data?.token) {
          setAuthError(verifyRes.error?.message || 'Wallet signature verification failed.');
          return false;
        }

        setStoredToken(verifyRes.data.token);
        await refreshUser();
        setModalOpen(false);
        return true;
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Wallet connection canceled.');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [refreshUser]
  );

  const disconnectWallet = useCallback(async () => {
    try {
      await activeProvider?.disconnect?.();
    } catch {
      // Ignore provider disconnect error
    }
    setActiveProvider(null);
    setWalletAddress(null);
    setWalletName(null);
  }, [activeProvider]);

  const signAndSendSerializedTx = useCallback(
    async (base64Tx: string): Promise<string> => {
      const provider = activeProvider || detectInjectedWallets()[0]?.provider;
      if (!provider) {
        throw new Error('Connect a Solana Devnet wallet first to approve this transaction.');
      }
      if (!provider.publicKey) {
        await provider.connect();
      }
      const raw = Uint8Array.from(atob(base64Tx), (c) => c.charCodeAt(0));
      const tx = Transaction.from(raw);
      const connection = new Connection(SOLANA_RPC, 'confirmed');

      if (provider.signAndSendTransaction) {
        const result = await provider.signAndSendTransaction(tx);
        const sig = typeof result === 'string' ? result : result.signature;
        await connection.confirmTransaction(sig, 'confirmed');
        return sig;
      }
      if (provider.signTransaction) {
        const signed = await provider.signTransaction(tx);
        const sig = await connection.sendRawTransaction(signed.serialize());
        await connection.confirmTransaction(sig, 'confirmed');
        return sig;
      }
      throw new Error('Connected wallet cannot sign Solana transactions.');
    },
    [activeProvider]
  );

  const logout = useCallback(async () => {
    await clientApiFetch('/api/v1/auth/logout', { method: 'POST' });
    setStoredToken(null);
    setUser(null);
    await disconnectWallet();
  }, [disconnectWallet]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);
    try {
      if (modalTab === 'register') {
        const cleanHandle =
          handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') ||
          email.split('@')[0]?.replace(/[^a-z0-9_]/g, '') ||
          `analyst_${Date.now().toString().slice(-4)}`;
        const res = await clientApiFetch<{ token: string; user: ScryUser }>(
          '/api/v1/auth/register',
          {
            method: 'POST',
            body: JSON.stringify({
              email: email.trim(),
              password,
              displayName: displayName.trim() || cleanHandle,
              handle: cleanHandle,
              role: 'analyst',
            }),
          }
        );
        if (!res.ok || !res.data?.token) {
          setAuthError(res.error?.message || 'Registration failed.');
          return;
        }
        setStoredToken(res.data.token);
        await refreshUser();
        setModalOpen(false);
      } else {
        const res = await clientApiFetch<{ token: string; user: ScryUser }>(
          '/api/v1/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({ email: email.trim(), password }),
          }
        );
        if (!res.ok || !res.data?.token) {
          setAuthError(res.error?.message || 'Invalid email or password.');
          return;
        }
        setStoredToken(res.data.token);
        await refreshUser();
        setModalOpen(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const value = useMemo<ScryAuthContextValue>(
    () => ({
      user,
      loading,
      walletAddress,
      walletName,
      availableWallets,
      openAuthModal,
      closeAuthModal,
      refreshUser,
      connectWalletAndSignIn,
      disconnectWallet,
      signAndSendSerializedTx,
      logout,
    }),
    [
      user,
      loading,
      walletAddress,
      walletName,
      availableWallets,
      openAuthModal,
      closeAuthModal,
      refreshUser,
      connectWalletAndSignIn,
      disconnectWallet,
      signAndSendSerializedTx,
      logout,
    ]
  );

  return (
    <ThemeProvider>
      <ScryAuthContext.Provider value={value}>
        <DarkAtmosphere />
        {children}

      {/* Clean White & Green Auth + Solana Wallet Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#092416]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to Scry"
        >
          <div className="relative w-full max-w-[440px] rounded-[24px] border border-[#D6E4DA] bg-white p-6 shadow-[0_30px_80px_rgba(9,36,22,0.28)]">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close modal"
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#5A7063] hover:bg-[#F5F9F5] hover:text-[#0D3B22]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <ScryLogo variant="mark" height={30} />
              <div>
                <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                  Sign in to Scry
                </h2>
                <p className="text-[12px] text-[#556B5E]">
                  Connect with your Solana wallet or researcher account
                </p>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="mt-5 grid grid-cols-3 gap-1.5 rounded-[14px] bg-[#F5F9F5] p-1">
              {(['wallet', 'login', 'register'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setModalTab(tab);
                    setAuthError(null);
                  }}
                  className={`rounded-[11px] py-2 text-[12px] font-semibold capitalize transition-colors ${
                    modalTab === tab
                      ? 'bg-white text-[#0D3B22] shadow-sm'
                      : 'text-[#5A7063] hover:text-[#0D3B22]'
                  }`}
                >
                  {tab === 'wallet' ? 'Solana Wallet' : tab === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              ))}
            </div>

            {authError && (
              <div className="mt-4 rounded-[14px] border border-[#EBC5C3] bg-[#FDEEEE] px-3.5 py-2.5 text-[12.5px] text-[#B63B37]">
                {authError}
              </div>
            )}

            {modalTab === 'wallet' ? (
              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-3 rounded-[16px] border border-[#D6E4DA] bg-[#F5F9F5] p-3.5">
                  <ScryMascot state="wink" goggles size={56} showGroundTrack={false} />
                  <div className="text-[12px] leading-relaxed text-[#4A6456]">
                    Sign a one-time message to verify ownership. Scry never asks for private keys or recovery phrases.
                  </div>
                </div>

                {availableWallets.length > 0 ? (
                  <div className="space-y-2">
                    {availableWallets.map((w) => (
                      <button
                        key={w.name}
                        type="button"
                        disabled={busy}
                        onClick={() => void connectWalletAndSignIn(w.name)}
                        className="flex w-full items-center justify-between rounded-[16px] border border-[#D6E4DA] bg-white px-4 py-3.5 text-left transition-all hover:border-[#16A34A] hover:bg-[#F5F9F5] disabled:opacity-60"
                      >
                        <span className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[#0D3B22]">
                          <Wallet className="h-4 w-4 text-[#16A34A]" />
                          <span>Connect {w.name}</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#15803D]">Detected</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[16px] border border-[#D6E4DA] bg-white p-4 text-center">
                    <p className="text-[13px] font-medium text-[#0D3B22]">
                      No Solana browser wallet detected
                    </p>
                    <p className="mt-1 text-[12px] text-[#5A7063]">
                      Install Phantom, Solflare, or Backpack to sign on Solana Devnet, or create a researcher account with email.
                    </p>
                    <div className="mt-3 flex justify-center gap-4">
                      <ScryButton
                        variant="secondary"
                        size="sm"
                        onClick={() => setModalTab('register')}
                      >
                        Create Email Account
                      </ScryButton>
                    </div>
                  </div>
                )}

                {walletAddress && (
                  <div className="flex items-center justify-between rounded-[12px] bg-[#EAF8EE] px-3.5 py-2 font-mono text-[11px] text-[#15803D]">
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5" />
                      Connected: {shortHash(walletAddress, 6, 6)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void disconnectWallet()}
                      className="inline-flex items-center gap-1 font-sans font-semibold text-[#0D3B22] hover:text-[#B63B37]"
                    >
                      <LogOut className="h-3 w-3" />
                      Disconnect
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleEmailSubmit} className="mt-5 space-y-3.5">
                {modalTab === 'register' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block space-y-1">
                      <span className="text-[12px] font-medium text-[#2E483A]">Display Name</span>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Ada Researcher"
                        className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px] text-[#16281E] focus:border-[#16A34A] focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[12px] font-medium text-[#2E483A]">Handle</span>
                      <input
                        type="text"
                        required
                        value={handle}
                        onChange={(e) => setHandle(e.target.value)}
                        placeholder="ada_research"
                        className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 font-mono text-[13px] text-[#16281E] focus:border-[#16A34A] focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#2E483A]">Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="researcher@scry.network"
                    className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px] text-[#16281E] focus:border-[#16A34A] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#2E483A]">Password</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px] text-[#16281E] focus:border-[#16A34A] focus:outline-none"
                  />
                </label>

                <div className="pt-1">
                  <ScryButton
                    type="submit"
                    variant="primary"
                    className="w-full rounded-[14px]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>
                      {busy
                        ? 'Authenticating...'
                        : modalTab === 'register'
                          ? 'Create Researcher Account'
                          : 'Sign In'}
                    </span>
                  </ScryButton>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      </ScryAuthContext.Provider>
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
