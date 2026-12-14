import {
  getDb,
  eq,
  inArray,
  sql,
  analystFollowers,
  analystSubmissions,
  researchParticipants,
  researchRuns,
  researchInquiries,
  userProfiles,
} from '@scry/database';

export interface AnalystCreatorProfile {
  userId: string;
  displayName: string;
  handle: string;
}

export interface AnalystUsageMetrics {
  usageUserCount: number;
  usageRunCount: number;
  followerCount: number;
  creatorProfile: AnalystCreatorProfile | null;
}

export async function attachAnalystUsageMetrics<
  T extends { id: string; ownerUserId: string | null }
>(rows: T[]): Promise<Array<T & AnalystUsageMetrics>> {
  if (rows.length === 0) return [];

  const db = getDb();
  const analystIds = Array.from(new Set(rows.map((r) => r.id)));
  const ownerIds = Array.from(
    new Set(rows.map((r) => r.ownerUserId).filter((uid): uid is string => Boolean(uid)))
  );

  const [participantUsage, submissionUsage, followerAgg, profiles] = await Promise.all([
    db
      .select({
        analystId: researchParticipants.analystId,
        runId: researchRuns.id,
        authorUserId: researchInquiries.authorUserId,
      })
      .from(researchParticipants)
      .innerJoin(researchRuns, eq(researchParticipants.runId, researchRuns.id))
      .innerJoin(researchInquiries, eq(researchRuns.inquiryId, researchInquiries.id))
      .where(inArray(researchParticipants.analystId, analystIds)),
    db
      .select({
        analystId: analystSubmissions.analystId,
        runId: researchRuns.id,
        authorUserId: researchInquiries.authorUserId,
      })
      .from(analystSubmissions)
      .innerJoin(researchRuns, eq(analystSubmissions.runId, researchRuns.id))
      .innerJoin(researchInquiries, eq(researchRuns.inquiryId, researchInquiries.id))
      .where(inArray(analystSubmissions.analystId, analystIds)),
    db
      .select({
        analystId: analystFollowers.analystId,
        count: sql<number>`count(*)::int`,
      })
      .from(analystFollowers)
      .where(inArray(analystFollowers.analystId, analystIds))
      .groupBy(analystFollowers.analystId),
    ownerIds.length > 0
      ? db
          .select({
            userId: userProfiles.userId,
            displayName: userProfiles.displayName,
            handle: userProfiles.handle,
          })
          .from(userProfiles)
          .where(inArray(userProfiles.userId, ownerIds))
      : Promise.resolve([]),
  ]);

  const usersByAnalyst = new Map<string, Set<string>>();
  const runsByAnalyst = new Map<string, Set<string>>();

  for (const row of [...participantUsage, ...submissionUsage]) {
    if (!row.analystId) continue;
    let userSet = usersByAnalyst.get(row.analystId);
    if (!userSet) {
      userSet = new Set<string>();
      usersByAnalyst.set(row.analystId, userSet);
    }
    if (row.authorUserId) userSet.add(row.authorUserId);

    let runSet = runsByAnalyst.get(row.analystId);
    if (!runSet) {
      runSet = new Set<string>();
      runsByAnalyst.set(row.analystId, runSet);
    }
    if (row.runId) runSet.add(row.runId);
  }

  const followerMap = new Map<string, number>();
  for (const f of followerAgg) {
    followerMap.set(f.analystId, Number(f.count) || 0);
  }

  const profileMap = new Map<string, AnalystCreatorProfile>();
  for (const p of profiles) {
    profileMap.set(p.userId, {
      userId: p.userId,
      displayName: p.displayName,
      handle: p.handle,
    });
  }

  return rows.map((row) => ({
    ...row,
    usageUserCount: usersByAnalyst.get(row.id)?.size ?? 0,
    usageRunCount: runsByAnalyst.get(row.id)?.size ?? 0,
    followerCount: followerMap.get(row.id) ?? 0,
    creatorProfile: row.ownerUserId ? (profileMap.get(row.ownerUserId) ?? null) : null,
  }));
}
