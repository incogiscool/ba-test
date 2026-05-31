import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { projects, tasks } from "@/lib/db/schema";

export type ProjectWithStats = {
  id: string;
  name: string;
  description: string | null;
  color: string;
  status: "active" | "archived";
  createdAt: Date;
  updatedAt: Date;
  taskCount: number;
  doneCount: number;
};

/** All projects owned by a user, with aggregate task counts for the cards. */
export async function getProjectsForUser(
  userId: string,
): Promise<ProjectWithStats[]> {
  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      color: projects.color,
      status: projects.status,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
      taskCount: sql<number>`count(${tasks.id})`,
      doneCount: sql<number>`sum(case when ${tasks.status} = 'done' then 1 else 0 end)`,
    })
    .from(projects)
    .leftJoin(tasks, eq(tasks.projectId, projects.id))
    .where(eq(projects.ownerId, userId))
    .groupBy(projects.id)
    .orderBy(desc(projects.updatedAt));

  return rows.map((r) => ({
    ...r,
    taskCount: Number(r.taskCount ?? 0),
    doneCount: Number(r.doneCount ?? 0),
  }));
}

/** A single project, scoped to its owner. Returns undefined if not owned. */
export async function getProjectForUser(projectId: string, userId: string) {
  return db.query.projects.findFirst({
    where: and(eq(projects.id, projectId), eq(projects.ownerId, userId)),
  });
}

/** Lightweight list for selects/filters. */
export async function getProjectOptions(userId: string) {
  return db
    .select({
      id: projects.id,
      name: projects.name,
      color: projects.color,
    })
    .from(projects)
    .where(eq(projects.ownerId, userId))
    .orderBy(projects.name);
}
