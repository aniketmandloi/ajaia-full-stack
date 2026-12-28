"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { listDocuments } from "@/client/api";
import { useResource } from "@/client/use-resource";
import { ROLE_LABELS } from "@/components/sharing/role-labels";
import { Badge } from "@/components/ui/badge";
import { LoadError, Loading } from "@/components/ui/status";
import type { DocumentSummary } from "@/shared/contract";
import { DocumentActions } from "./document-actions";
import { formatRelativeTime } from "./format-relative-time";

export function DocumentLists() {
  const { resource, retry } = useResource(listDocuments);

  return (
    <div className="space-y-12">
      <Section title="My documents" action={<DocumentActions />}>
        {resource.status === "loading" && <Loading label="Loading documents." />}
        {resource.status === "error" && (
          <LoadError message={resource.message} onRetry={retry} />
        )}
        {resource.status === "ready" && (
          <DocumentList
            documents={resource.data.owned}
            empty="No documents yet. Create one to start writing, or import a file."
          />
        )}
      </Section>
      {resource.status === "ready" && (
        <Section title="Shared with me">
          <DocumentList
            documents={resource.data.shared}
            empty="Nothing here yet. Documents that others share with you appear in this list."
          />
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title}>
      <div className="mb-3 flex min-h-10 flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function DocumentList({
  documents,
  empty,
}: {
  documents: DocumentSummary[];
  empty: string;
}) {
  if (documents.length === 0) {
    return <p className="py-6 text-muted">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-rule bg-page">
      {documents.map((document) => (
        <DocumentRow key={document.id} document={document} />
      ))}
    </ul>
  );
}

function DocumentRow({ document }: { document: DocumentSummary }) {
  return (
    <li className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 hover:bg-accent-soft">
      <Link
        href={`/documents/${document.id}`}
        // Stretched over the row, so that all of it can be clicked.
        className="min-w-0 truncate font-document text-lg after:absolute after:inset-0"
      >
        {document.title}
      </Link>
      <div className="flex flex-wrap items-baseline gap-x-4 text-sm text-muted">
        {document.access !== "owner" && (
          <>
            <span>Owned by {document.owner.name}</span>
            <Badge>{ROLE_LABELS[document.access]}</Badge>
          </>
        )}
        <time dateTime={document.updatedAt}>
          Updated {formatRelativeTime(document.updatedAt)}
        </time>
      </div>
    </li>
  );
}
