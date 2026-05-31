"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { logActivity } from "@/lib/activity";
import {
  ProjectSchema,
  fieldErrors,
  type ActionState,
} from "@/lib/validations";

export async function createProjectAction(
  name: string,
  description: string,
  color: string,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = ProjectSchema.safeParse({ name, description, color });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const [project] = await db
    .insert(projects)
    .values({
      name: parsed.data.name,
      description: parsed.data.description || null,
      color: parsed.data.color,
      ownerId: user.id,
    })
    .returning({ id: projects.id });

  await logActivity({
    userId: user.id,
    type: "project_created",
    projectId: project.id,
    metadata: { name: parsed.data.name },
  });

  revalidatePath("/projects");
  revalidatePath("/dashboard");
  return { ok: true, message: "Project created" };
}

export async function updateProjectAction(
  id: string,
  name: string,
  description: string,
  color: string,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = ProjectSchema.safeParse({ name, description, color });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const owned = await db.query.projects.findFirst({
    where: and(eq(projects.id, id), eq(projects.ownerId, user.id)),
  });
  if (!owned) return { errors: { _: ["Project not found"] } };

  await db
    .update(projects)
    .set({
      name: parsed.data.name,
      description: parsed.data.description || null,
      color: parsed.data.color,
    })
    .where(eq(projects.id, id));

  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  return { ok: true, message: "Project updated" };
}

export async function deleteProjectAction(id: string) {
  const user = await requireUser();

  await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.ownerId, user.id)));

  revalidatePath("/projects");
  revalidatePath("/dashboard");
  redirect("/projects");
}
