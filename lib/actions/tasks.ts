"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { comments, projects, tasks } from "@/lib/db/schema";
import type { TaskStatus } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { logActivity } from "@/lib/activity";
import { getNextPosition, getTaskWithProject } from "@/lib/db/queries/tasks";
import {
  CommentSchema,
  TaskSchema,
  fieldErrors,
  type ActionState,
} from "@/lib/validations";

/** Verify a project belongs to the user; returns it or null. */
async function projectOwnedBy(projectId: string, userId: string) {
  return db.query.projects.findFirst({
    where: and(eq(projects.id, projectId), eq(projects.ownerId, userId)),
  });
}

function parseDueDate(value: FormDataEntryValue | null): Date | null {
  if (typeof value !== "string" || value === "") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function createTaskAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const projectId = String(formData.get("projectId") ?? "");

  const project = await projectOwnedBy(projectId, user.id);
  if (!project) return { errors: { _: ["Project not found"] } };

  const parsed = TaskSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    priority: formData.get("priority") || "medium",
    status: formData.get("status") || "todo",
    dueDate: formData.get("dueDate") ?? "",
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const { title, description, priority, status } = parsed.data;
  const position = await getNextPosition(projectId, status as TaskStatus);

  const [task] = await db
    .insert(tasks)
    .values({
      projectId,
      title,
      description: description || null,
      priority: priority as "low" | "medium" | "high",
      status: status as TaskStatus,
      dueDate: parseDueDate(formData.get("dueDate")),
      completedAt: status === "done" ? new Date() : null,
      position,
    })
    .returning({ id: tasks.id });

  await logActivity({
    userId: user.id,
    type: "task_created",
    projectId,
    taskId: task.id,
    metadata: { title },
  });

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/dashboard");
  return { ok: true, message: "Task created" };
}

/**
 * Used by the board's optimistic drag/drop and by the tasks API route.
 * Typed args (not FormData) so client components can call it directly.
 */
export async function updateTaskStatusAction(taskId: string, status: TaskStatus) {
  const user = await requireUser();
  const row = await getTaskWithProject(taskId);
  if (!row || row.ownerId !== user.id) {
    throw new Error("Task not found");
  }

  const previous = row.task.status;
  if (previous === status) return { ok: true };

  await db
    .update(tasks)
    .set({
      status,
      completedAt: status === "done" ? new Date() : null,
    })
    .where(eq(tasks.id, taskId));

  await logActivity({
    userId: user.id,
    type:
      status === "done"
        ? "task_completed"
        : previous === "done"
          ? "task_reopened"
          : "status_changed",
    projectId: row.task.projectId,
    taskId,
    metadata: { from: previous, to: status },
  });

  revalidatePath(`/projects/${row.task.projectId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateTaskAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const taskId = String(formData.get("id") ?? "");
  const row = await getTaskWithProject(taskId);
  if (!row || row.ownerId !== user.id) {
    return { errors: { _: ["Task not found"] } };
  }

  const parsed = TaskSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    priority: formData.get("priority") || "medium",
    status: formData.get("status") || row.task.status,
    dueDate: formData.get("dueDate") ?? "",
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const { title, description, priority, status } = parsed.data;
  await db
    .update(tasks)
    .set({
      title,
      description: description || null,
      priority: priority as "low" | "medium" | "high",
      status: status as TaskStatus,
      dueDate: parseDueDate(formData.get("dueDate")),
      completedAt:
        status === "done"
          ? (row.task.completedAt ?? new Date())
          : null,
    })
    .where(eq(tasks.id, taskId));

  revalidatePath(`/projects/${row.task.projectId}`);
  revalidatePath("/dashboard");
  return { ok: true, message: "Task updated" };
}

export async function deleteTaskAction(taskId: string) {
  const user = await requireUser();
  const row = await getTaskWithProject(taskId);
  if (!row || row.ownerId !== user.id) {
    throw new Error("Task not found");
  }

  await db.delete(tasks).where(eq(tasks.id, taskId));

  revalidatePath(`/projects/${row.task.projectId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function addCommentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const taskId = String(formData.get("taskId") ?? "");
  const row = await getTaskWithProject(taskId);
  if (!row || row.ownerId !== user.id) {
    return { errors: { _: ["Task not found"] } };
  }

  const parsed = CommentSchema.safeParse({ body: formData.get("body") });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  await db.insert(comments).values({
    taskId,
    authorId: user.id,
    body: parsed.data.body,
  });

  await logActivity({
    userId: user.id,
    type: "comment_added",
    projectId: row.task.projectId,
    taskId,
  });

  revalidatePath(`/projects/${row.task.projectId}`);
  return { ok: true, message: "Comment added" };
}
