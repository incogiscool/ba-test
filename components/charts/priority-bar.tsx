"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";

import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { PRIORITY_META } from "@/lib/ui";
import type { TaskPriority } from "@/lib/db/schema";

const COLORS: Record<string, string> = {
  low: "var(--color-chart-2)",
  medium: "var(--color-chart-3)",
  high: "var(--color-chart-5)",
};

const chartConfig: ChartConfig = { count: { label: "Tasks" } };

export function PriorityBar({
  data,
}: {
  data: { priority: string; count: number }[];
}) {
  const order: TaskPriority[] = ["high", "medium", "low"];
  const chartData = order.map((p) => ({
    priority: p,
    label: PRIORITY_META[p].label,
    count: data.find((d) => d.priority === p)?.count ?? 0,
    fill: COLORS[p],
  }));

  return (
    <ChartContainer config={chartConfig} className="h-[240px] w-full">
      <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid horizontal={false} />
        <YAxis
          type="category"
          dataKey="label"
          tickLine={false}
          axisLine={false}
          width={70}
        />
        <XAxis type="number" hide />
        <ChartTooltip content={<ChartTooltipContent nameKey="label" />} />
        <Bar dataKey="count" radius={5}>
          {chartData.map((entry) => (
            <Cell key={entry.priority} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
