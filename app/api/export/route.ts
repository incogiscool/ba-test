import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { projects, tasks, users } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/auth/dal";

/** Export all of the user's tasks as a CSV download (non-JSON response). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select({
      project: projects.name,
      title: tasks.title,
      status: tasks.status,
      priority: tasks.priority,
      assignee: users.name,
      dueDate: tasks.dueDate,
      createdAt: tasks.createdAt,
    })
    .from(tasks)
    .innerJoin(projects, eq(tasks.projectId, projects.id))
    .leftJoin(users, eq(tasks.assigneeId, users.id))
    .where(eq(projects.ownerId, user.id));

  const header = [
    "Project",
    "Title",
    "Status",
    "Priority",
    "Assignee",
    "Due Date",
    "Created At",
  ];

  const escape = (value: unknown) => {
    const s = value == null ? "" : String(value);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [
        r.project,
        r.title,
        r.status,
        r.priority,
        r.assignee ?? "",
        r.dueDate ? r.dueDate.toISOString().slice(0, 10) : "",
        r.createdAt.toISOString(),
      ]
        .map(escape)
        .join(","),
    ),
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="tasks.csv"',
    },
  });
}
