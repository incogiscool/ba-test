"use client";

import { Cell, Pie, PieChart } from "recharts";

import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { STATUS_META } from "@/lib/ui";
import type { TaskStatus } from "@/lib/db/schema";

const COLORS: Record<string, string> = {
  todo: "var(--color-chart-2)",
  in_progress: "var(--color-chart-1)",
  done: "var(--color-chart-3)",
};

const chartConfig: ChartConfig = {
  count: { label: "Tasks" },
  todo: { label: "To Do" },
  in_progress: { label: "In Progress" },
  done: { label: "Done" },
};

export function StatusDonut({
  data,
}: {
  data: { status: string; count: number }[];
}) {
  const chartData = data.map((d) => ({
    status: d.status,
    label: STATUS_META[d.status as TaskStatus]?.label ?? d.status,
    count: d.count,
    fill: COLORS[d.status] ?? "var(--color-chart-5)",
  }));

  const total = chartData.reduce((sum, d) => sum + d.count, 0);

  if (total === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
        No tasks yet
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[240px]">
      <PieChart>
        <ChartTooltip content={<ChartTooltipContent nameKey="label" />} />
        <Pie
          data={chartData}
          dataKey="count"
          nameKey="label"
          innerRadius={55}
          strokeWidth={2}
        >
          {chartData.map((entry) => (
            <Cell key={entry.status} fill={entry.fill} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="label" />} />
      </PieChart>
    </ChartContainer>
  );
}
