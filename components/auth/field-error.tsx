import type { FieldErrors } from "@/lib/validations";

export function FieldError({
  errors,
  name,
}: {
  errors?: FieldErrors;
  name: string;
}) {
  const messages = errors?.[name];
  if (!messages?.length) return null;
  return <p className="text-sm text-destructive">{messages[0]}</p>;
}

/** Renders top-level (`_`) form errors, e.g. "Invalid email or password". */
export function FormError({ errors }: { errors?: FieldErrors }) {
  const messages = errors?._;
  if (!messages?.length) return null;
  return (
    <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {messages[0]}
    </div>
  );
}
