"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { updateTaskStatusAction } from "@/lib/actions/tasks";
import { TaskCard } from "@/components/tasks/task-card";
import { STATUS_META } from "@/lib/ui";
import { TASK_STATUSES } from "@/lib/db/schema";
import type { TaskStatus } from "@/lib/db/schema";
import type { TaskWithAssignee, CommentWithAuthor } from "@/lib/db/queries/tasks";

export function TaskBoard({
  tasks,
  commentsByTask,
  currentUser,
}: {
  tasks: TaskWithAssignee[];
  commentsByTask: Record<string, CommentWithAuthor[]>;
  currentUser: { id: string; name: string };
}) {
  const [, startTransition] = useTransition();

  // Optimistic layer: applying a status move updates the UI instantly; if the
  // server action throws, React rolls this state back automatically.
  const [optimisticTasks, applyMove] = useOptimistic<
    TaskWithAssignee[],
    { taskId: string; status: TaskStatus }
  >(tasks, (state, { taskId, status }) =>
    state.map((t) => (t.id === taskId ? { ...t, status } : t)),
  );

  function move(taskId: string, status: TaskStatus) {
    startTransition(async () => {
      applyMove({ taskId, status });
      try {
        await updateTaskStatusAction(taskId, status);
      } catch {
        toast.error("Could not move task");
      }
    });
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {TASK_STATUSES.map((status) => {
        const columnTasks = optimisticTasks.filter((t) => t.status === status);
        return (
          <div key={status} className="rounded-lg bg-muted/40 p-3">
            <div className="mb-3 flex items-center gap-2 px-1">
              <span className={`size-2.5 rounded-full ${STATUS_META[status].dot}`} />
              <h3 className="text-sm font-medium">{STATUS_META[status].label}</h3>
              <span className="ml-auto rounded-full bg-background px-2 text-xs tabular-nums text-muted-foreground">
                {columnTasks.length}
              </span>
            </div>
            <div className="space-y-2">
              {columnTasks.length === 0 ? (
                <p className="px-1 py-6 text-center text-xs text-muted-foreground">
                  Nothing here
                </p>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    comments={commentsByTask[task.id] ?? []}
                    currentUser={currentUser}
                    onMove={move}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
