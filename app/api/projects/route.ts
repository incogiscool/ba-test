import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth/dal";
import { getProjectsForUser } from "@/lib/db/queries/projects";
import { logActivity } from "@/lib/activity";
import { ProjectSchema, fieldErrors } from "@/lib/validations";

/** List the current user's projects. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getProjectsForUser(user.id);
  return NextResponse.json({ projects: data });
}

/** Create a project from a JSON body. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", errors: fieldErrors(parsed.error) },
      { status: 422 },
    );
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
    .returning();

  await logActivity({
    userId: user.id,
    type: "project_created",
    projectId: project.id,
    metadata: { name },
  });

  revalidatePath("/projects");
  revalidatePath("/dashboard");
  return NextResponse.json({ project }, { status: 201 });
}
