import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, MoreVertical, Trash2 } from "lucide-react";

import { requireUser } from "@/lib/auth/dal";
import { getProjectForUser } from "@/lib/db/queries/projects";
import {
  getCommentsForProject,
  getTasksForProject,
} from "@/lib/db/queries/tasks";
import { deleteProjectAction } from "@/lib/actions/projects";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TaskBoard } from "@/components/tasks/task-board";
import { NewTaskForm } from "@/components/tasks/new-task-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}): Promise<Metadata> {
  const { projectId } = await params;
  const user = await requireUser();
  const project = await getProjectForUser(projectId, user.id);
  return { title: project ? `${project.name} — Tasklate` : "Project — Tasklate" };
}

export default async function ProjectBoardPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const user = await requireUser();

  const project = await getProjectForUser(projectId, user.id);
  if (!project) notFound();

  const [tasks, commentsByTask] = await Promise.all([
    getTasksForProject(projectId),
    getCommentsForProject(projectId),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link
          href="/projects"
          className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          All projects
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="size-4 rounded-full"
              style={{ backgroundColor: project.color }}
            />
            <div>
              <h1 className="text-2xl font-semibold">{project.name}</h1>
              {project.description ? (
                <p className="text-sm text-muted-foreground">
                  {project.description}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NewTaskForm projectId={project.id} />
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="icon" aria-label="Project menu" />
                }
              >
                <MoreVertical className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <form action={deleteProjectAction}>
                  <input type="hidden" name="id" value={project.id} />
                  <DropdownMenuItem
                    variant="destructive"
                    render={<button type="submit" className="w-full" />}
                  >
                    <Trash2 className="size-4" />
                    Delete project
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <TaskBoard
        tasks={tasks}
        commentsByTask={commentsByTask}
        currentUser={{ id: user.id, name: user.name }}
      />
    </div>
  );
}
