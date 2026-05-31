import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ACTIVITY_VERB, formatRelative } from "@/lib/ui";
import type { Analytics } from "@/lib/db/queries/analytics";

function describe(item: Analytics["recentActivity"][number]): string {
  const verb = ACTIVITY_VERB[item.type] ?? item.type;
  let detail = "";
  if (item.metadata) {
    try {
      const meta = JSON.parse(item.metadata) as Record<string, string>;
      if (meta.name) detail = ` “${meta.name}”`;
      else if (meta.title) detail = ` “${meta.title}”`;
      else if (meta.to) detail = ` to ${meta.to.replace("_", " ")}`;
    } catch {
      /* ignore malformed metadata */
    }
  }
  return `${verb}${detail}`;
}

export function ActivityFeed({
  items,
}: {
  items: Analytics["recentActivity"];
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                <div className="min-w-0">
                  <p className="leading-snug">
                    <span className="font-medium">{item.userName}</span>{" "}
                    {describe(item)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatRelative(item.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
