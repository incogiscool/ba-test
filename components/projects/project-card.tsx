import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectWithStats } from "@/lib/db/queries/projects";

export function ProjectCard({ project }: { project: ProjectWithStats }) {
  const progress =
    project.taskCount > 0
      ? Math.round((project.doneCount / project.taskCount) * 100)
      : 0;

  return (
    <Link href={`/projects/${project.id}`} className="group">
      <Card className="h-full transition-shadow group-hover:shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="size-3 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              <CardTitle className="truncate">{project.name}</CardTitle>
            </div>
            {project.status === "archived" ? (
              <Badge variant="secondary">Archived</Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">
            {project.description || "No description"}
          </p>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>
                {project.doneCount}/{project.taskCount} tasks done
              </span>
              <span className="tabular-nums">{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${progress}%`, backgroundColor: project.color }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
