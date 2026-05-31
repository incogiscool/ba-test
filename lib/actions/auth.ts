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

function safeNext(next: FormDataEntryValue | null): string {
  const value = typeof next === "string" ? next : "";
  // Only allow internal absolute paths to avoid open redirects.
  return value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export async function signupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = SignupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const { name, email, password } = parsed.data;

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  if (existing) {
    return { errors: { email: ["An account with this email already exists"] } };
  }

  const { hash, salt } = await hashPassword(password);
  const [user] = await db
    .insert(users)
    .values({ name, email, passwordHash: hash, passwordSalt: salt })
    .returning({ id: users.id });

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const { email, password } = parsed.data;
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });

  // Same error for unknown email vs bad password (avoid user enumeration).
  const valid =
    user && (await verifyPassword(password, user.passwordHash, user.passwordSalt));
  if (!user || !valid) {
    return { errors: { _: ["Invalid email or password"] } };
  }

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { errors: { _: ["Not authenticated"] } };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) {
    return { errors: { name: ["Name must be at least 2 characters"] } };
  }

  await db.update(users).set({ name }).where(eq(users.id, user.id));
  return { ok: true, message: "Profile updated" };
}
