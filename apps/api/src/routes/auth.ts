import type { FastifyInstance } from 'fastify';
import { LAMPORTS_PER_SOL, PublicKey, SystemProgram } from '@solana/web3.js';
import { PrivyClient } from '@privy-io/server-auth';
import {
  AuthError,
  ConflictError,
  ValidationError,
  generateSecureToken,
  hashPassword,
  optionalEnv,
  sha256Hex,
  verifyPassword,
} from '@scry/shared';
import {
  registerUserSchema,
  loginUserSchema,
  walletNonceSchema,
  walletVerifySchema,
} from '@scry/validation';
import {
  getDb,
  eq,
  and,
  users,
  userProfiles,
  sessions,
  wallets,
  walletVerifications,
} from '@scry/database';
import {
  SolanaCommitmentClient,
  buildInitializeResearcherIx,
  verifySolanaWalletSignature,
} from '@scry/solana';
import { requireAuth } from '../middleware/auth.js';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function extractFirstName(googleName?: string | null, email?: string | null): string {
  if (googleName && googleName.trim()) {
    const first = googleName.trim().split(/\s+/)[0] || googleName.trim();
    return first.charAt(0).toUpperCase() + first.slice(1);
  }
  if (email && email.includes('@')) {
    const localPart = email.split('@')[0] || '';
    const firstToken = localPart.split(/[._+\-\d]+/).filter(Boolean)[0] || localPart;
    if (firstToken.length >= 2) {
      return firstToken.charAt(0).toUpperCase() + firstToken.slice(1).toLowerCase();
    }
  }
  return 'Researcher';
}

function getPrivyServerClient(): PrivyClient {
  const appId = optionalEnv('PRIVY_APP_ID', optionalEnv('NEXT_PUBLIC_PRIVY_APP_ID', ''));
  const appSecret = optionalEnv('PRIVY_APP_SECRET', '');
  if (!appId || !appSecret) {
    throw new AuthError('Privy authentication is not configured on the server');
  }
  return new PrivyClient(appId, appSecret);
}

export async function registerAuthRoutes(app: FastifyInstance) {
  const db = getDb();

  app.post('/api/v1/auth/register', async (req, reply) => {
    const parsed = registerUserSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid registration payload', parsed.error.flatten());
    const { email, password, displayName, handle, role } = parsed.data;

    const existingEmail = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (existingEmail.length > 0) throw new ConflictError('Email is already registered');

    const existingHandle = await db.select().from(userProfiles).where(eq(userProfiles.handle, handle.toLowerCase()));
    if (existingHandle.length > 0) throw new ConflictError('Handle is already taken');

    const [user] = await db
      .insert(users)
      .values({
        email: email.toLowerCase(),
        passwordHash: hashPassword(password),
        role,
      })
      .returning();

    const [profile] = await db
      .insert(userProfiles)
      .values({
        userId: user!.id,
        handle: handle.toLowerCase(),
        displayName,
      })
      .returning();

    const token = generateSecureToken(32);
    await db.insert(sessions).values({
      userId: user!.id,
      tokenHash: sha256Hex(token),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? null,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });

    return reply.status(201).send({
      ok: true,
      data: {
        token,
        user: {
          id: user!.id,
          email: user!.email,
          role: user!.role,
          handle: profile!.handle,
          displayName: profile!.displayName,
        },
      },
    });
  });

  app.post('/api/v1/auth/login', async (req) => {
    const parsed = loginUserSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid login payload', parsed.error.flatten());

    const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email.toLowerCase()));
    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      throw new AuthError('Invalid email or password');
    }

    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, user.id));
    const token = generateSecureToken(32);
    await db.insert(sessions).values({
      userId: user.id,
      tokenHash: sha256Hex(token),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? null,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });

    return {
      ok: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          handle: profile?.handle ?? null,
          displayName: profile?.displayName ?? null,
        },
      },
    };
  });

  app.post('/api/v1/auth/logout', { preHandler: requireAuth }, async (req) => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const tokenHash = sha256Hex(authHeader.slice(7).trim());
      await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.tokenHash, tokenHash));
    }
    return { ok: true, data: { loggedOut: true } };
  });

  app.get('/api/v1/auth/me', { preHandler: requireAuth }, async (req) => {
    const [user] = await db.select().from(users).where(eq(users.id, req.auth!.userId));
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, req.auth!.userId));
    const userWallets = await db.select().from(wallets).where(eq(wallets.userId, req.auth!.userId));

    return {
      ok: true,
      data: {
        id: user!.id,
        email: user!.email,
        role: user!.role,
        profile,
        wallets: userWallets,
      },
    };
  });

  app.post('/api/v1/auth/wallet/nonce', async (req) => {
    const parsed = walletNonceSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid wallet nonce request', parsed.error.flatten());
    const { walletAddress, network } = parsed.data;

    try {
      new PublicKey(walletAddress);
    } catch {
      throw new ValidationError('Invalid Solana public key');
    }

    const nonce = generateSecureToken(16);
    const issuedAt = new Date().toISOString();
    const message = `Scry Network Authentication\nWallet: ${walletAddress}\nNetwork: ${network}\nNonce: ${nonce}\nIssued At: ${issuedAt}`;

    await db.insert(walletVerifications).values({
      walletAddress,
      network,
      nonce,
      message,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    return { ok: true, data: { nonce, message, network } };
  });

  app.post('/api/v1/auth/wallet/verify', async (req) => {
    const parsed = walletVerifySchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid wallet verify payload', parsed.error.flatten());
    const { walletAddress, signature, nonce, network } = parsed.data;

    const [verification] = await db
      .select()
      .from(walletVerifications)
      .where(and(eq(walletVerifications.nonce, nonce), eq(walletVerifications.walletAddress, walletAddress)));

    if (!verification) throw new AuthError('Wallet nonce not found');
    if (verification.usedAt) throw new AuthError('Wallet nonce already used (replay prevented)');
    if (verification.expiresAt.getTime() < Date.now()) throw new AuthError('Wallet nonce expired');

    const valid = verifySolanaWalletSignature({
      walletAddress,
      message: verification.message,
      signature,
    });
    if (!valid) throw new AuthError('Invalid Solana wallet signature');

    await db
      .update(walletVerifications)
      .set({ usedAt: new Date() })
      .where(eq(walletVerifications.id, verification.id));

    // Link to authenticated user OR find/create wallet user
    let userId = req.auth?.userId;
    const [existingWallet] = await db
      .select()
      .from(wallets)
      .where(and(eq(wallets.address, walletAddress), eq(wallets.network, network)));

    if (existingWallet) {
      userId = existingWallet.userId;
      await db.update(wallets).set({ verifiedAt: new Date() }).where(eq(wallets.id, existingWallet.id));
    } else {
      if (!userId) {
        const [newUser] = await db.insert(users).values({ role: 'analyst' }).returning();
        userId = newUser!.id;
        await db.insert(userProfiles).values({
          userId,
          handle: `sol_${walletAddress.slice(0, 8).toLowerCase()}`,
          displayName: `Researcher ${walletAddress.slice(0, 6)}`,
        });
      }
      await db.insert(wallets).values({
        userId,
        address: walletAddress,
        network,
        isPrimary: true,
        verifiedAt: new Date(),
      });
    }

    const token = generateSecureToken(32);
    await db.insert(sessions).values({
      userId: userId!,
      tokenHash: sha256Hex(token),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? null,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });

    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId!));
    return {
      ok: true,
      data: {
        token,
        verified: true,
        walletAddress,
        network,
        user: { id: userId, handle: profile?.handle, displayName: profile?.displayName },
      },
    };
  });

  app.post('/api/v1/auth/privy/sync', async (req) => {
    const body = (req.body || {}) as { accessToken?: string; walletAddress?: string };
    const authHeader = req.headers.authorization;
    const rawToken =
      body.accessToken ||
      (authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');

    if (!rawToken) {
      throw new AuthError('Missing Privy access token');
    }

    const privy = getPrivyServerClient();
    let claims: { userId: string };
    try {
      claims = await privy.verifyAuthToken(rawToken);
    } catch {
      throw new AuthError('Invalid or expired Privy access token');
    }

    const privyUser = await privy.getUser(claims.userId);
    const network = optionalEnv('SOLANA_NETWORK', 'devnet');

    const rawEmail =
      privyUser.email?.address ||
      privyUser.google?.email ||
      null;
    const normalizedEmail = rawEmail ? rawEmail.toLowerCase() : null;

    // Locate embedded Solana wallet first, else any linked Solana wallet
    const linkedAccounts = (privyUser.linkedAccounts || []) as Array<{
      type?: string;
      address?: string;
      chainType?: string;
      walletClientType?: string;
    }>;

    const embeddedSolana = linkedAccounts.find(
      (a) =>
        a.type === 'wallet' &&
        a.chainType === 'solana' &&
        a.walletClientType === 'privy' &&
        a.address
    );
    const anySolana = linkedAccounts.find(
      (a) => a.type === 'wallet' && a.chainType === 'solana' && a.address
    );

    let solanaAddress = embeddedSolana?.address || anySolana?.address || null;
    if (!solanaAddress && body.walletAddress) {
      try {
        solanaAddress = new PublicKey(body.walletAddress).toBase58();
      } catch {
        solanaAddress = null;
      }
    }

    const googleProfileName = privyUser.google?.name || null;
    const firstName = extractFirstName(googleProfileName, normalizedEmail);

    // Find existing global Scry user by email or linked Solana wallet
    let userRow = normalizedEmail
      ? (await db.select().from(users).where(eq(users.email, normalizedEmail)))[0]
      : undefined;

    if (!userRow && solanaAddress) {
      const [existingWallet] = await db
        .select()
        .from(wallets)
        .where(and(eq(wallets.address, solanaAddress), eq(wallets.network, network)));
      if (existingWallet) {
        userRow = (await db.select().from(users).where(eq(users.id, existingWallet.userId)))[0];
      }
    }

    if (!userRow) {
      const [created] = await db
        .insert(users)
        .values({
          email: normalizedEmail,
          role: 'analyst',
        })
        .returning();
      userRow = created!;

      const baseHandle = (
        normalizedEmail?.split('@')[0] ||
        (solanaAddress ? `sol_${solanaAddress.slice(0, 8)}` : `scry_${claims.userId.slice(-6)}`)
      )
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 22);
      const uniqueHandle = `${baseHandle || 'analyst'}_${generateSecureToken(2)}`;

      await db.insert(userProfiles).values({
        userId: userRow.id,
        handle: uniqueHandle,
        displayName: firstName,
      });
    } else if (normalizedEmail && !userRow.email) {
      await db.update(users).set({ email: normalizedEmail }).where(eq(users.id, userRow.id));
    }

    // Keep profile display name aligned with Google profile first name when available
    const [existingProfile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userRow.id));

    if (!existingProfile) {
      await db.insert(userProfiles).values({
        userId: userRow.id,
        handle: `scry_${generateSecureToken(4)}`,
        displayName: firstName,
      });
    } else if (
      googleProfileName ||
      (normalizedEmail &&
        (existingProfile.displayName.startsWith('Researcher') || !existingProfile.displayName))
    ) {
      if (existingProfile.displayName !== firstName) {
        await db
          .update(userProfiles)
          .set({ displayName: firstName })
          .where(eq(userProfiles.userId, userRow.id));
      }
    }

    // Link dedicated Solana wallet globally to this Scry user
    if (solanaAddress) {
      const [existingWallet] = await db
        .select()
        .from(wallets)
        .where(and(eq(wallets.address, solanaAddress), eq(wallets.network, network)));
      if (!existingWallet) {
        await db.insert(wallets).values({
          userId: userRow.id,
          address: solanaAddress,
          network,
          isPrimary: true,
          verifiedAt: new Date(),
        });
      }
    }

    const token = generateSecureToken(32);
    await db.insert(sessions).values({
      userId: userRow.id,
      tokenHash: sha256Hex(token),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? null,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });

    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userRow.id));
    const userWallets = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, userRow.id));

    return {
      ok: true,
      data: {
        token,
        walletAddress: solanaAddress,
        firstName,
        user: {
          id: userRow.id,
          email: normalizedEmail || userRow.email,
          role: userRow.role,
          handle: profile?.handle ?? null,
          displayName: profile?.displayName ?? firstName,
          profile,
          wallets: userWallets,
        },
      },
    };
  });

  app.post('/api/v1/auth/wallet/init-researcher-tx', { preHandler: requireAuth }, async (req) => {
    const body = (req.body || {}) as { walletAddress?: string };
    if (!body.walletAddress) throw new ValidationError('walletAddress is required');
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, req.auth!.userId));
    const solana = new SolanaCommitmentClient();
    const authority = new PublicKey(body.walletAddress);
    const { instruction, pda } = buildInitializeResearcherIx({
      authority,
      profileHashHex: sha256Hex(JSON.stringify({ userId: req.auth!.userId, handle: profile?.handle })),
      handleHashHex: sha256Hex(profile?.handle || req.auth!.userId),
      programId: solana.programId,
    });
    const unsigned = await solana.buildUnsignedTransaction(authority, [instruction]);
    return {
      ok: true,
      data: {
        network: solana.network,
        programId: solana.programId.toBase58(),
        researcherPda: pda.toBase58(),
        ...unsigned,
      },
    };
  });

  app.post('/api/v1/auth/wallet/devnet-fund', { preHandler: requireAuth }, async (req) => {
    const network = optionalEnv('SOLANA_NETWORK', 'devnet');
    if (network !== 'devnet') {
      throw new ValidationError('Free test SOL funding is only available on Solana Devnet');
    }
    const body = (req.body || {}) as { walletAddress?: string };
    if (!body.walletAddress) {
      throw new ValidationError('walletAddress is required');
    }
    let recipient: PublicKey;
    try {
      recipient = new PublicKey(body.walletAddress);
    } catch {
      throw new ValidationError('Invalid Solana wallet address');
    }

    const solana = new SolanaCommitmentClient();
    const currentLamports = await solana.connection.getBalance(recipient, 'confirmed');
    const MIN_BALANCE = Math.round(0.02 * LAMPORTS_PER_SOL);
    if (currentLamports >= MIN_BALANCE) {
      return {
        ok: true,
        data: {
          funded: false,
          alreadyFunded: true,
          balanceSol: currentLamports / LAMPORTS_PER_SOL,
          message: 'Your wallet already has enough Devnet SOL for signing transactions.',
        },
      };
    }

    const topUpLamports = Math.round(0.05 * LAMPORTS_PER_SOL);
    try {
      const authority = solana.loadAuthorityKeypair();
      const ix = SystemProgram.transfer({
        fromPubkey: authority.publicKey,
        toPubkey: recipient,
        lamports: topUpLamports,
      });
      const tx = await solana.sendWithKeypair(authority, [ix]);
      const newBalance = await solana.connection.getBalance(recipient, 'confirmed');
      return {
        ok: true,
        data: {
          funded: true,
          amountSol: 0.05,
          txSignature: tx.signature,
          explorerUrl: tx.explorerUrl,
          balanceSol: newBalance / LAMPORTS_PER_SOL,
          message: 'Added 0.05 Devnet SOL to your wallet so you can sign and verify records.',
        },
      };
    } catch (err) {
      // Fallback to Solana Devnet RPC airdrop if authority transfer fails
      try {
        const sig = await solana.connection.requestAirdrop(recipient, topUpLamports);
        await solana.connection.confirmTransaction(sig, 'confirmed');
        const newBalance = await solana.connection.getBalance(recipient, 'confirmed');
        return {
          ok: true,
          data: {
            funded: true,
            amountSol: 0.05,
            txSignature: sig,
            balanceSol: newBalance / LAMPORTS_PER_SOL,
            message: 'Airdropped 0.05 Devnet SOL to your wallet.',
          },
        };
      } catch {
        throw new ValidationError(
          err instanceof Error
            ? `Unable to fund Devnet wallet right now: ${err.message}`
            : 'Unable to fund Devnet wallet right now. Please use faucet.solana.com.'
        );
      }
    }
  });
}
