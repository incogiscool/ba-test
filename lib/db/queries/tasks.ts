import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { comments, projects, tasks, users } from "@/lib/db/schema";
import type { Task } from "@/lib/db/schema";

export type TaskWithAssignee = Task & {
  assignee: { id: string; name: string } | null;
  // Computed server-side so client components don't call Date.now() in render.
  isOverdue: boolean;
};

/** All tasks for a project (ownership enforced by the caller). */
export async function getTasksForProject(
  projectId: string,
): Promise<TaskWithAssignee[]> {
  const rows = await db
    .select({
      task: tasks,
      assignee: { id: users.id, name: users.name },
    })
    .from(tasks)
    .leftJoin(users, eq(tasks.assigneeId, users.id))
    .where(eq(tasks.projectId, projectId))
    .orderBy(asc(tasks.position), desc(tasks.createdAt));

  const now = Date.now();
  return rows.map((r) => ({
    ...r.task,
    assignee: r.assignee?.id ? r.assignee : null,
    isOverdue:
      !!r.task.dueDate &&
      r.task.status !== "done" &&
      r.task.dueDate.getTime() < now,
  }));
}

/**
 * A single task joined to its parent project (to check ownership) and assignee.
 */
export async function getTaskWithProject(taskId: string) {
  const row = await db
    .select({
      task: tasks,
      ownerId: projects.ownerId,
      projectName: projects.name,
    })
    .from(tasks)
    .innerJoin(projects, eq(tasks.projectId, projects.id))
    .where(eq(tasks.id, taskId))
    .limit(1);

  return row[0];
}

export type CommentWithAuthor = {
  id: string;
  body: string;
  createdAt: Date;
  author: { id: string; name: string };
};

export async function getCommentsForTask(
  taskId: string,
): Promise<CommentWithAuthor[]> {
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      authorId: users.id,
      authorName: users.name,
    })
    .from(comments)
    .innerJoin(users, eq(comments.authorId, users.id))
    .where(eq(comments.taskId, taskId))
    .orderBy(asc(comments.createdAt));

  return rows.map((r) => ({
    id: r.id,
    body: r.body,
    createdAt: r.createdAt,
    author: { id: r.authorId, name: r.authorName },
  }));
}

/** All comments for a project's tasks, grouped by task id. */
export async function getCommentsForProject(
  projectId: string,
): Promise<Record<string, CommentWithAuthor[]>> {
  const rows = await db
    .select({
      id: comments.id,
      taskId: comments.taskId,
      body: comments.body,
      createdAt: comments.createdAt,
      authorId: users.id,
      authorName: users.name,
    })
    .from(comments)
    .innerJoin(tasks, eq(comments.taskId, tasks.id))
    .innerJoin(users, eq(comments.authorId, users.id))
    .where(eq(tasks.projectId, projectId))
    .orderBy(asc(comments.createdAt));

  const grouped: Record<string, CommentWithAuthor[]> = {};
  for (const r of rows) {
    (grouped[r.taskId] ??= []).push({
      id: r.id,
      body: r.body,
      createdAt: r.createdAt,
      author: { id: r.authorId, name: r.authorName },
    });
  }
  return grouped;
}

/** Next position value for a status column (append to bottom). */
export async function getNextPosition(projectId: string, status: Task["status"]) {
  const rows = await db
    .select({ position: tasks.position })
    .from(tasks)
    .where(and(eq(tasks.projectId, projectId), eq(tasks.status, status)))
    .orderBy(desc(tasks.position))
    .limit(1);
  return (rows[0]?.position ?? -1) + 1;
}
