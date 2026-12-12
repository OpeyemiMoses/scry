import type { FastifyInstance } from 'fastify';
import { PublicKey } from '@solana/web3.js';
import {
  AuthError,
  ConflictError,
  ValidationError,
  generateSecureToken,
  hashPassword,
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
}
