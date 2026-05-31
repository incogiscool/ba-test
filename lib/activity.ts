import "server-only";

import { db } from "@/lib/db";
import { activity } from "@/lib/db/schema";
import type { ActivityType } from "@/lib/db/schema";

export async function logActivity(input: {
  userId: string;
  type: ActivityType;
  projectId?: string | null;
  taskId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  await db.insert(activity).values({
    userId: input.userId,
    type: input.type,
    projectId: input.projectId ?? null,
    taskId: input.taskId ?? null,
    metadata: input.metadata ? JSON.stringify(input.metadata) : null,
  });
}
