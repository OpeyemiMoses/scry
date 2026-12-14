import { getDb, and, eq, inArray, sql, bookmarks, reactions } from '@scry/database';

export interface DossierEngagementCounts {
  reactionCount: number;
  bookmarkCount: number;
}

export async function attachDossierEngagementCounts<T extends { id: string }>(
  rows: T[]
): Promise<Array<T & DossierEngagementCounts>> {
  if (rows.length === 0) return [];

  const db = getDb();
  const ids = Array.from(new Set(rows.map((r) => r.id)));

  const [reactionAgg, bookmarkAgg] = await Promise.all([
    db
      .select({
        targetId: reactions.targetId,
        count: sql<number>`count(*)::int`,
      })
      .from(reactions)
      .where(and(eq(reactions.targetType, 'dossier'), inArray(reactions.targetId, ids)))
      .groupBy(reactions.targetId),
    db
      .select({
        targetId: bookmarks.targetId,
        count: sql<number>`count(*)::int`,
      })
      .from(bookmarks)
      .where(and(eq(bookmarks.targetType, 'dossier'), inArray(bookmarks.targetId, ids)))
      .groupBy(bookmarks.targetId),
  ]);

  const reactionMap = new Map<string, number>();
  for (const r of reactionAgg) {
    reactionMap.set(r.targetId, Number(r.count) || 0);
  }

  const bookmarkMap = new Map<string, number>();
  for (const b of bookmarkAgg) {
    bookmarkMap.set(b.targetId, Number(b.count) || 0);
  }

  return rows.map((row) => ({
    ...row,
    reactionCount: reactionMap.get(row.id) ?? 0,
    bookmarkCount: bookmarkMap.get(row.id) ?? 0,
  }));
}

export async function countReactionsForTarget(targetType: string, targetId: string): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reactions)
    .where(and(eq(reactions.targetType, targetType), eq(reactions.targetId, targetId)));
  return Number(row?.count) || 0;
}

export async function countBookmarksForTarget(targetType: string, targetId: string): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(bookmarks)
    .where(and(eq(bookmarks.targetType, targetType), eq(bookmarks.targetId, targetId)));
  return Number(row?.count) || 0;
}
