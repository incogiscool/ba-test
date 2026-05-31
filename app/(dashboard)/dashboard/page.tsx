import type { Metadata } from "next";
import Link from "next/link";

import { requireUser } from "@/lib/auth/dal";
import { getAnalyticsForUser } from "@/lib/db/queries/analytics";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { RefreshButton } from "@/components/dashboard/refresh-button";
import { StatusDonut } from "@/components/charts/status-donut";
import { PriorityBar } from "@/components/charts/priority-bar";
import { ThroughputLine } from "@/components/charts/throughput-line";

export const metadata: Metadata = { title: "Dashboard — Tasklate" };

export default async function DashboardPage() {
  const user = await requireUser();
  const analytics = await getAnalyticsForUser(user.id);

  const maxProject = Math.max(1, ...analytics.byProject.map((p) => p.count));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {user.name.split(" ")[0]}. Here&apos;s how your work is
            tracking.
          </p>
        </div>
        <div className="flex gap-2">
          <RefreshButton />
          <Button
            render={<a href="/api/export" />}
            nativeButton={false}
            size="sm"
            variant="outline"
          >
            Export CSV
          </Button>
          <Button
            render={<Link href="/projects" />}
            nativeButton={false}
            size="sm"
          >
            View projects
          </Button>
        </div>
      </div>

      <KpiCards kpis={analytics.kpis} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Completed tasks</CardTitle>
            <CardDescription>Throughput over the last 14 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ThroughputLine data={analytics.throughput} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By status</CardTitle>
            <CardDescription>Current task distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <StatusDonut data={analytics.byStatus} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>By priority</CardTitle>
            <CardDescription>Open and closed tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <PriorityBar data={analytics.byPriority} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tasks by project</CardTitle>
            <CardDescription>Where the work lives</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.byProject.length === 0 ? (
              <p className="text-sm text-muted-foreground">No projects yet.</p>
            ) : (
              analytics.byProject.map((p) => (
                <div key={p.project} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="truncate">{p.project}</span>
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {p.count}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(p.count / maxProject) * 100}%`,
                        backgroundColor: p.color,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <ActivityFeed items={analytics.recentActivity} />
      </div>
    </div>
  );
}
