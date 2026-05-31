"use client";

import { useOptimistic, useRef, useTransition } from "react";
import { Send } from "lucide-react";

import { addCommentAction } from "@/lib/actions/tasks";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatRelative, initials } from "@/lib/ui";
import type { CommentWithAuthor } from "@/lib/db/queries/tasks";

type OptimisticComment = CommentWithAuthor & { pending?: boolean };

export function CommentThread({
  taskId,
  comments,
  currentUser,
}: {
  taskId: string;
  comments: CommentWithAuthor[];
  currentUser: { id: string; name: string };
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [, startTransition] = useTransition();
  const [optimistic, addOptimistic] = useOptimistic<
    OptimisticComment[],
    string
  >(comments, (state, body) => [
    ...state,
    {
      id: `optimistic-${Date.now()}`,
      body,
      createdAt: new Date(),
      author: { id: currentUser.id, name: currentUser.name },
      pending: true,
    },
  ]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = String(new FormData(e.currentTarget).get("body") ?? "").trim();
    if (!body) return;
    formRef.current?.reset();
    startTransition(async () => {
      addOptimistic(body);
      await addCommentAction(taskId, body);
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {optimistic.length === 0 ? (
          <p className="text-sm text-muted-foreground">No comments yet.</p>
        ) : (
          optimistic.map((c) => (
            <div key={c.id} className="flex gap-3">
              <Avatar className="size-7">
                <AvatarFallback className="text-xs">
                  {initials(c.author.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium">{c.author.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {c.pending ? "sending…" : formatRelative(c.createdAt)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {c.body}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="flex items-end gap-2"
      >
        <Textarea
          name="body"
          placeholder="Write a comment…"
          rows={2}
          className="resize-none"
        />
        <Button type="submit" size="icon" aria-label="Send comment">
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}
