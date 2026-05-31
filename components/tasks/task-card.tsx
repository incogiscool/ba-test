"use client";

import { useState, useTransition } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { deleteTaskAction } from "@/lib/actions/tasks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { CommentThread } from "@/components/tasks/comment-thread";
import { PRIORITY_META, STATUS_META, formatDate } from "@/lib/ui";
import { TASK_STATUSES } from "@/lib/db/schema";
import type { TaskStatus } from "@/lib/db/schema";
import type { TaskWithAssignee, CommentWithAuthor } from "@/lib/db/queries/tasks";

export function TaskCard({
  task,
  comments,
  currentUser,
  onMove,
}: {
  task: TaskWithAssignee;
  comments: CommentWithAuthor[];
  currentUser: { id: string; name: string };
  onMove: (taskId: string, status: TaskStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const [deleting, startDelete] = useTransition();

  const idx = TASK_STATUSES.indexOf(task.status);
  const overdue = task.isOverdue;

  function handleDelete() {
    startDelete(async () => {
      try {
        await deleteTaskAction(task.id);
        toast.success("Task deleted");
        setOpen(false);
      } catch {
        toast.error("Could not delete task");
      }
    });
  }

  return (
    <>
      <Card
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter") setOpen(true);
        }}
        className="cursor-pointer gap-2 p-3 shadow-sm transition-shadow hover:shadow-md"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium leading-snug">{task.title}</p>
          <Badge className={PRIORITY_META[task.priority].badge} variant="secondary">
            {PRIORITY_META[task.priority].label}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {task.assignee ? <span>{task.assignee.name}</span> : null}
          {task.dueDate ? (
            <span className={`flex items-center gap-1 ${overdue ? "text-rose-500" : ""}`}>
              <CalendarDays className="size-3" />
              {formatDate(task.dueDate)}
            </span>
          ) : null}
          {comments.length > 0 ? (
            <span className="flex items-center gap-1">
              <MessageSquare className="size-3" />
              {comments.length}
            </span>
          ) : null}
        </div>

        <div className="mt-1 flex items-center justify-between">
          <Button
            size="icon"
            variant="ghost"
            className="size-7"
            disabled={idx === 0}
            aria-label="Move left"
            onClick={(e) => {
              e.stopPropagation();
              onMove(task.id, TASK_STATUSES[idx - 1]);
            }}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-xs text-muted-foreground">
            {STATUS_META[task.status].label}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="size-7"
            disabled={idx === TASK_STATUSES.length - 1}
            aria-label="Move right"
            onClick={(e) => {
              e.stopPropagation();
              onMove(task.id, TASK_STATUSES[idx + 1]);
            }}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{task.title}</DialogTitle>
            <DialogDescription className="flex flex-wrap gap-2 pt-1">
              <Badge variant="secondary" className={STATUS_META[task.status].badge}>
                {STATUS_META[task.status].label}
              </Badge>
              <Badge variant="secondary" className={PRIORITY_META[task.priority].badge}>
                {PRIORITY_META[task.priority].label} priority
              </Badge>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">
              {task.description || "No description provided."}
            </p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Assignee</p>
                <p>{task.assignee?.name ?? "Unassigned"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Due date</p>
                <p>{formatDate(task.dueDate)}</p>
              </div>
            </div>

            <Separator />
            <div>
              <h4 className="mb-3 text-sm font-medium">
                Comments ({comments.length})
              </h4>
              <CommentThread
                taskId={task.id}
                comments={comments}
                currentUser={currentUser}
              />
            </div>

            <Separator />
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              <Trash2 className="size-4" />
              {deleting ? "Deleting…" : "Delete task"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
