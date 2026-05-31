import Link from "next/link";
import { FolderX } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function ProjectNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <FolderX className="size-10 text-muted-foreground" />
      <div>
        <h2 className="text-lg font-semibold">Project not found</h2>
        <p className="text-sm text-muted-foreground">
          This project doesn&apos;t exist or you don&apos;t have access to it.
        </p>
      </div>
      <Button render={<Link href="/projects" />} nativeButton={false}>
        Back to projects
      </Button>
    </div>
  );
}
