"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { updateProfileAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/auth/field-error";

export function ProfileForm({
  user,
}: {
  user: { name: string; email: string };
}) {
  const [state, action, pending] = useActionState(updateProfileAction, {});

  useEffect(() => {
    if (state.ok) toast.success(state.message ?? "Saved");
  }, [state]);

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={user.name} required />
        <FieldError errors={state.errors} name="name" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={user.email} disabled />
        <p className="text-xs text-muted-foreground">
          Email cannot be changed in this demo.
        </p>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
