import type { Metadata } from "next";

import { requireUser } from "@/lib/auth/dal";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "@/components/settings/profile-form";

export const metadata: Metadata = { title: "Settings — Tasklate" };

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account profile.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Profile
            <Badge variant="secondary" className="capitalize">
              {user.role}
            </Badge>
          </CardTitle>
          <CardDescription>
            Update how your name appears across Tasklate.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm user={{ name: user.name, email: user.email }} />
        </CardContent>
      </Card>
    </div>
  );
}
