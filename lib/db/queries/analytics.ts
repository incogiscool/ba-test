import "server-only";

import { and, desc, eq, gte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { activity, projects, tasks, users } from "@/lib/db/schema";

export type Analytics = {
  kpis: {
    totalTasks: number;
    completedTasks: number;
    completedThisWeek: number;
    overdue: number;
    activeProjects: number;
  };
  byStatus: { status: string; count: number }[];
  byPriority: { priority: string; count: number }[];
  byProject: { project: string; color: string; count: number }[];
  throughput: { date: string; completed: number }[];
  recentActivity: {
    id: string;
    type: string;
    metadata: string | null;
    createdAt: Date;
    userName: string;
  }[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Compute every dashboard metric for a user's projects in one place.
 *
 * Note: Cache Components are disabled in this demo, so this runs per request.
 * That's fine for the data volumes here; mutations call `revalidatePath`
 * to refresh the dashboard.
 */
export async function getAnalyticsForUser(userId: string): Promise<Analytics> {
  const now = Date.now();
  const weekAgo = new Date(now - 7 * DAY_MS);
  const windowStart = new Date(now - 13 * DAY_MS);
  // Normalize to local midnight so day buckets line up with the chart labels.
  const windowStartDay = new Date(windowStart);
  windowStartDay.setHours(0, 0, 0, 0);

  // Owned project ids — every task metric is scoped to these.
  const ownedProjects = await db
    .select({ id: projects.id, name: projects.name, color: projects.color, status: projects.status })
    .from(projects)
    .where(eq(projects.ownerId, userId));
  const ownedIds = ownedProjects.map((p) => p.id);

  if (ownedIds.length === 0) {
    return emptyAnalytics();
  }

  const ownedTask = and(
    eq(projects.ownerId, userId),
  );

  // Status counts.
  const statusRows = await db
    .select({ status: tasks.status, count: sql<number>`count(*)` })
    .from(tasks)
    .innerJoin(projects, eq(tasks.projectId, projects.id))
    .where(ownedTask)
    .groupBy(tasks.status);

  // Priority counts.
  const priorityRows = await db
    .select({ priority: tasks.priority, count: sql<number>`count(*)` })
    .from(tasks)
    .innerJoin(projects, eq(tasks.projectId, projects.id))
    .where(ownedTask)
    .groupBy(tasks.priority);

  // Tasks per project.
  const projectRows = await db
    .select({
      project: projects.name,
      color: projects.color,
      count: sql<number>`count(${tasks.id})`,
    })
    .from(projects)
    .leftJoin(tasks, eq(tasks.projectId, projects.id))
    .where(eq(projects.ownerId, userId))
    .groupBy(projects.id)
    .orderBy(desc(sql`count(${tasks.id})`));

  // Throughput: tasks completed per day over the last 14 days.
  const completedRows = await db
    .select({ completedAt: tasks.completedAt })
    .from(tasks)
    .innerJoin(projects, eq(tasks.projectId, projects.id))
    .where(
      and(eq(projects.ownerId, userId), gte(tasks.completedAt, windowStartDay)),
    );

  // KPI aggregates.
  const [totals] = await db
    .select({
      total: sql<number>`count(*)`,
      done: sql<number>`sum(case when ${tasks.status} = 'done' then 1 else 0 end)`,
      overdue: sql<number>`sum(case when ${tasks.dueDate} is not null and ${tasks.dueDate} < ${now} and ${tasks.status} != 'done' then 1 else 0 end)`,
    })
    .from(tasks)
    .innerJoin(projects, eq(tasks.projectId, projects.id))
    .where(eq(projects.ownerId, userId));

  const [weekly] = await db
    .select({ count: sql<number>`count(*)` })
    .from(tasks)
    .innerJoin(projects, eq(tasks.projectId, projects.id))
    .where(and(eq(projects.ownerId, userId), gte(tasks.completedAt, weekAgo)));

  // Recent activity feed.
  const recent = await db
    .select({
      id: activity.id,
      type: activity.type,
      metadata: activity.metadata,
      createdAt: activity.createdAt,
      userName: users.name,
    })
    .from(activity)
    .innerJoin(users, eq(activity.userId, users.id))
    .where(eq(activity.userId, userId))
    .orderBy(desc(activity.createdAt))
    .limit(8);

  // Build the 14-day buckets (filling gaps with 0).
  const buckets = new Map<string, number>();
  for (let i = 0; i < 14; i++) {
    const d = new Date(windowStartDay.getTime() + i * DAY_MS);
    buckets.set(dayKey(d), 0);
  }
  for (const row of completedRows) {
    if (!row.completedAt) continue;
    const key = dayKey(row.completedAt);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  const activeProjects = ownedProjects.filter((p) => p.status === "active").length;

  return {
    kpis: {
      totalTasks: Number(totals?.total ?? 0),
      completedTasks: Number(totals?.done ?? 0),
      completedThisWeek: Number(weekly?.count ?? 0),
      overdue: Number(totals?.overdue ?? 0),
      activeProjects,
    },
    byStatus: statusRows.map((r) => ({
      status: r.status,
      count: Number(r.count),
    })),
    byPriority: priorityRows.map((r) => ({
      priority: r.priority,
      count: Number(r.count),
    })),
    byProject: projectRows.map((r) => ({
      project: r.project,
      color: r.color,
      count: Number(r.count ?? 0),
    })),
    throughput: Array.from(buckets.entries()).map(([date, completed]) => ({
      date,
      completed,
    })),
    recentActivity: recent,
  };
}

function dayKey(d: Date) {
  const local = new Date(d);
  local.setHours(0, 0, 0, 0);
  return local.toISOString().slice(0, 10);
}

function emptyAnalytics(): Analytics {
  return {
    kpis: {
      totalTasks: 0,
      completedTasks: 0,
      completedThisWeek: 0,
      overdue: 0,
      activeProjects: 0,
    },
    byStatus: [],
    byPriority: [],
    byProject: [],
    throughput: [],
    recentActivity: [],
  };
}
