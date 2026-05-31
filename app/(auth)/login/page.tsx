import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in — Tasklate" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <>
      <LoginForm next={next} />
      <p className="mt-6 text-center text-xs text-muted-foreground">
        Demo account: <span className="font-medium">demo@demo.com</span> /{" "}
        <span className="font-medium">password123</span>
      </p>
    </>
  );
}
