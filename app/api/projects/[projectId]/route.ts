import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth/dal";
import { getTasksForProject } from "@/lib/db/queries/tasks";
import { ProjectSchema, fieldErrors } from "@/lib/validations";

type Context = { params: Promise<{ projectId: string }> };

/** A project must belong to the user; returns it or a Response to short-circuit. */
async function loadOwned(projectId: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });
  if (!project) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  if (project.ownerId !== user.id) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user, project };
}

export async function GET(_request: Request, { params }: Context) {
  const { projectId } = await params;
  const result = await loadOwned(projectId);
  if (result.error) return result.error;

  const tasks = await getTasksForProject(projectId);
  return NextResponse.json({ project: result.project, tasks });
}

export async function PATCH(request: Request, { params }: Context) {
  const { projectId } = await params;
  const result = await loadOwned(projectId);
  if (result.error) return result.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ProjectSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", errors: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  const [updated] = await db
    .update(projects)
    .set({
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description || null }
        : {}),
      ...(parsed.data.color !== undefined ? { color: parsed.data.color } : {}),
    })
    .where(and(eq(projects.id, projectId), eq(projects.ownerId, result.user.id)))
    .returning();

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  return NextResponse.json({ project: updated });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { projectId } = await params;
  const result = await loadOwned(projectId);
  if (result.error) return result.error;

  await db
    .delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.ownerId, result.user.id)));

  revalidatePath("/projects");
  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true });
}
