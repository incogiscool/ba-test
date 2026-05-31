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
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = ProjectSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    color: formData.get("color") || "#6366f1",
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const { name, description, color } = parsed.data;
  const [project] = await db
    .insert(projects)
    .values({
      name,
      description: description || null,
      color,
      ownerId: user.id,
    })
    .returning({ id: projects.id });

  await logActivity({
    userId: user.id,
    type: "project_created",
    projectId: project.id,
    metadata: { name },
  });

  revalidatePath("/projects");
  revalidatePath("/dashboard");
  return { ok: true, message: "Project created" };
}

export async function updateProjectAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const parsed = ProjectSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    color: formData.get("color") || "#6366f1",
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const owned = await db.query.projects.findFirst({
    where: and(eq(projects.id, id), eq(projects.ownerId, user.id)),
  });
  if (!owned) return { errors: { _: ["Project not found"] } };

  const { name, description, color } = parsed.data;
  await db
    .update(projects)
    .set({ name, description: description || null, color })
    .where(eq(projects.id, id));

  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  return { ok: true, message: "Project updated" };
}

export async function deleteProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");

  await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.ownerId, user.id)));

  revalidatePath("/projects");
  revalidatePath("/dashboard");
  redirect("/projects");
}
