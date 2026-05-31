import {
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  ListTodo,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { Analytics } from "@/lib/db/queries/analytics";

export function KpiCards({ kpis }: { kpis: Analytics["kpis"] }) {
  const items = [
    {
      label: "Total tasks",
      value: kpis.totalTasks,
      icon: ListTodo,
      tint: "text-blue-500",
    },
    {
      label: "Completed this week",
      value: kpis.completedThisWeek,
      icon: CheckCircle2,
      tint: "text-emerald-500",
    },
    {
      label: "Overdue",
      value: kpis.overdue,
      icon: CalendarClock,
      tint: "text-rose-500",
    },
    {
      label: "Active projects",
      value: kpis.activeProjects,
      icon: FolderKanban,
      tint: "text-violet-500",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map(({ label, value, icon: Icon, tint }) => (
        <Card key={label}>
          <CardContent className="flex items-center justify-between gap-3 py-1">
            <div>
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="text-3xl font-semibold tabular-nums">{value}</p>
            </div>
            <Icon className={`size-8 ${tint}`} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
