"use client";

import Link from "next/link";
import { getSession } from "@/client/api";
import { useResource } from "@/client/use-resource";
import { PersonMark } from "@/components/ui/person-mark";

export function AppHeader() {
  const { resource } = useResource(getSession);

  return (
    <header className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8">
      <Link href="/" className="font-document text-xl font-semibold">
        Ajaia Docs
      </Link>
      <div className="flex min-w-0 items-center gap-4 text-sm">
        {resource.status === "ready" && (
          <span className="flex min-w-0 items-center gap-2">
            <PersonMark user={resource.data} />
            <span className="truncate">{resource.data.name}</span>
          </span>
        )}
        {/* A link, not a sign-out button: the session must outlive the page so
            that a document's pending edits are saved as the right user. */}
        <Link
          href="/login"
          className="shrink-0 text-muted underline decoration-rule underline-offset-4 transition-colors duration-200 hover:text-fg hover:decoration-accent"
        >
          Switch user
        </Link>
      </div>
    </header>
  );
}
