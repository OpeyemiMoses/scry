import type { FastifyRequest, FastifyReply } from 'fastify';
import {
  AuthError,
  ForbiddenError,
  sha256Hex,
} from '@scry/shared';
import {
  getDb,
  eq,
  and,
  isNull,
  gt,
  sessions,
  users,
  userProfiles,
  apiKeys,
  apiUsage,
  organizationMembers,
} from '@scry/database';

export interface AuthContext {
  userId: string;
  role: string;
  email: string | null;
  handle: string | null;
  apiKeyId?: string;
  scopes?: string[];
}

declare module 'fastify' {
  interface FastifyRequest {
    auth?: AuthContext;
  }
}

export async function resolveAuth(req: FastifyRequest): Promise<AuthContext | undefined> {
  const db = getDb();

  // 1. Check Developer API Key (x-api-key)
  const rawApiKey = req.headers['x-api-key'];
  if (typeof rawApiKey === 'string' && rawApiKey.startsWith('scry_')) {
    const keyHash = sha256Hex(rawApiKey);
    const [keyRow] = await db
      .select()
      .from(apiKeys)
      .where(and(eq(apiKeys.keyHash, keyHash), eq(apiKeys.isActive, true)));

    if (!keyRow) throw new AuthError('Invalid or revoked API key');
    if (keyRow.expiresAt && keyRow.expiresAt.getTime() < Date.now()) {
      throw new AuthError('API key has expired');
    }

    const [user] = await db.select().from(users).where(eq(users.id, keyRow.userId));
    if (!user || user.status !== 'active') throw new AuthError('Account inactive');
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, user.id));

    void db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, keyRow.id));

    return {
      userId: user.id,
      role: user.role,
      email: user.email,
      handle: profile?.handle ?? null,
      apiKeyId: keyRow.id,
      scopes: keyRow.scopes,
    };
  }

  // 2. Check Bearer Session Token
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (!token) return undefined;
    const tokenHash = sha256Hex(token);
    const [session] = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.revokedAt), gt(sessions.expiresAt, new Date())));

    if (!session) throw new AuthError('Invalid or expired session token');

    const [user] = await db.select().from(users).where(eq(users.id, session.userId));
    if (!user || user.status !== 'active') throw new AuthError('Account inactive');
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, user.id));

    return {
      userId: user.id,
      role: user.role,
      email: user.email,
      handle: profile?.handle ?? null,
    };
  }

  return undefined;
}

export async function optionalAuth(req: FastifyRequest) {
  try {
    req.auth = await resolveAuth(req);
  } catch {
    req.auth = undefined;
  }
}

export async function requireAuth(req: FastifyRequest, _reply: FastifyReply) {
  const ctx = await resolveAuth(req);
  if (!ctx) throw new AuthError('Authentication required');
  req.auth = ctx;
}

export function requireScope(scope: string) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    await requireAuth(req, reply);
    if (req.auth?.apiKeyId && req.auth.scopes && !req.auth.scopes.includes(scope)) {
      throw new ForbiddenError(`API key lacks required scope '${scope}'`);
    }
  };
}

export async function requireAdmin(req: FastifyRequest, reply: FastifyReply) {
  await requireAuth(req, reply);
  if (req.auth?.role !== 'platform_admin') {
    throw new ForbiddenError('Platform administrator access required');
  }
}

export async function assertOrgMember(userId: string, organizationId: string): Promise<boolean> {
  const db = getDb();
  const [m] = await db
    .select()
    .from(organizationMembers)
    .where(and(eq(organizationMembers.organizationId, organizationId), eq(organizationMembers.userId, userId)));
  return Boolean(m);
}

export async function recordApiUsage(apiKeyId: string, method: string, path: string, statusCode: number, latencyMs: number) {
  try {
    const db = getDb();
    await db.insert(apiUsage).values({
      apiKeyId,
      method,
      path: path.slice(0, 255),
      statusCode,
      latencyMs,
    });
  } catch {
    // Non-fatal
  }
}
