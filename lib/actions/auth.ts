"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth/dal";
import {
  LoginSchema,
  SignupSchema,
  fieldErrors,
  type ActionState,
} from "@/lib/validations";

function safeNext(next: string | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function signupAction(
  name: string,
  email: string,
  password: string,
  next?: string,
): Promise<ActionState> {
  const parsed = SignupSchema.safeParse({ name, email, password });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const existing = await db.query.users.findFirst({
    where: eq(users.email, parsed.data.email),
  });
  if (existing) {
    return { errors: { email: ["An account with this email already exists"] } };
  }

  const { hash, salt } = await hashPassword(parsed.data.password);
  const [user] = await db
    .insert(users)
    .values({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: hash,
      passwordSalt: salt,
    })
    .returning({ id: users.id });

  await createSession(user.id);
  redirect(safeNext(next));
}

export async function loginAction(
  email: string,
  password: string,
  next?: string,
): Promise<ActionState> {
  const parsed = LoginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const user = await db.query.users.findFirst({
    where: eq(users.email, parsed.data.email),
  });

  // Same error for unknown email vs bad password (avoid user enumeration).
  const valid =
    user && (await verifyPassword(parsed.data.password, user.passwordHash, user.passwordSalt));
  if (!user || !valid) {
    return { errors: { _: ["Invalid email or password"] } };
  }

  await createSession(user.id);
  redirect(safeNext(next));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function updateProfileAction(name: string): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { errors: { _: ["Not authenticated"] } };

  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { errors: { name: ["Name must be at least 2 characters"] } };
  }

  await db.update(users).set({ name: trimmed }).where(eq(users.id, user.id));
  return { ok: true, message: "Profile updated" };
}
