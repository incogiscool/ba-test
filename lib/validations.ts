import { z } from "zod";

import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/db/schema";

export const SignupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const ProjectSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a valid color")
    .default("#6366f1"),
});

export const TaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  priority: z.enum(TASK_PRIORITIES as [string, ...string[]]).default("medium"),
  status: z.enum(TASK_STATUSES as [string, ...string[]]).default("todo"),
  dueDate: z.string().optional().or(z.literal("")),
});

export const TaskStatusSchema = z.object({
  status: z.enum(TASK_STATUSES as [string, ...string[]]),
});

export const CommentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty").max(1000),
});

export const ProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
});

export type FieldErrors = Record<string, string[]>;

/** Shape returned by form-bound server actions for useActionState. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  errors?: FieldErrors;
};

/** Map a ZodError into the FieldErrors shape our forms expect. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
