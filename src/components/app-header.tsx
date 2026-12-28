"use client";

import Link from "next/link";
import { getSession } from "@/client/api";
import { useResource } from "@/client/use-resource";

export function AppHeader() {
  const { resource } = useResource(getSession);

  return (
    <header className="flex h-14 items-center justify-between gap-4 bg-ink px-5 text-white [--focus-ring:var(--color-guide)] sm:px-8">
      <Link href="/" className="font-document text-lg font-semibold">
        Ajaia Docs
      </Link>
      <div className="flex min-w-0 items-center gap-4 text-sm">
        {resource.status === "ready" && (
          <span className="truncate">{resource.data.name}</span>
        )}
        {/* A link, not a sign-out button: the session must outlive the page so
            that a document's pending edits are saved as the right user. */}
        <Link
          href="/login"
          className="shrink-0 text-guide underline underline-offset-4 hover:text-white"
        >
          Switch user
        </Link>
      </div>
    </header>
  );
}
