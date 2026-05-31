import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/db/schema";
import type { TaskStatus } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth/dal";
import { getTaskWithProject } from "@/lib/db/queries/tasks";
import { logActivity } from "@/lib/activity";

type Context = { params: Promise<{ taskId: string }> };

const PatchSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  status: z.enum(TASK_STATUSES as [string, ...string[]]).optional(),
  priority: z.enum(TASK_PRIORITIES as [string, ...string[]]).optional(),
});

async function loadOwned(taskId: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const row = await getTaskWithProject(taskId);
  if (!row) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  if (row.ownerId !== user.id) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user, row };
}

export async function PATCH(request: Request, { params }: Context) {
  const { taskId } = await params;
  const result = await loadOwned(taskId);
  if (result.error) return result.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 422 });
  }

  const { title, status, priority } = parsed.data;
  const prevStatus = result.row.task.status;

  const [updated] = await db
    .update(tasks)
    .set({
      ...(title !== undefined ? { title } : {}),
      ...(priority !== undefined
        ? { priority: priority as "low" | "medium" | "high" }
        : {}),
      ...(status !== undefined
        ? {
            status: status as TaskStatus,
            completedAt: status === "done" ? new Date() : null,
          }
        : {}),
    })
    .where(eq(tasks.id, taskId))
    .returning();

  if (status !== undefined && status !== prevStatus) {
    await logActivity({
      userId: result.user.id,
      type: status === "done" ? "task_completed" : "status_changed",
      projectId: result.row.task.projectId,
      taskId,
      metadata: { from: prevStatus, to: status },
    });
  }

  revalidatePath(`/projects/${result.row.task.projectId}`);
  revalidatePath("/dashboard");
  return NextResponse.json({ task: updated });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { taskId } = await params;
  const result = await loadOwned(taskId);
  if (result.error) return result.error;

  await db.delete(tasks).where(eq(tasks.id, taskId));

  revalidatePath(`/projects/${result.row.task.projectId}`);
  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true });
}
