"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { listDocuments } from "@/client/api";
import { setOpening } from "@/client/opening-document";
import { useResource } from "@/client/use-resource";
import { ROLE_LABELS } from "@/components/sharing/role-labels";
import { Badge } from "@/components/ui/badge";
import { personColor } from "@/components/ui/person-mark";
import { LoadError, Loading } from "@/components/ui/status";
import type { DocumentSummary, TiptapDoc } from "@/shared/contract";
import { DocumentActions } from "./document-actions";
import { formatRelativeTime } from "./format-relative-time";
import { PageSheet } from "./page-sheet";
import { SheetPreview } from "./sheet-preview";

const GRID =
  "grid grid-cols-[repeat(auto-fill,minmax(min(13rem,calc(50%-0.75rem)),1fr))] gap-x-6 gap-y-10 sm:gap-x-9";

export function DocumentLists() {
  const { resource, retry } = useResource(listDocuments);

  return (
    <div className="space-y-16">
      <Section title="My documents" action={<DocumentActions />}>
        {resource.status === "loading" && <LoadingSheets />}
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

/** Outlines where the sheets will be put down. */
function LoadingSheets() {
  return (
    <div className="animate-appear [animation-delay:250ms]">
      <ul aria-hidden className={GRID}>
        {[0, 1, 2].map((sheet) => (
          <li
            key={sheet}
            className="aspect-4/5 animate-pulse rounded-sm border border-dashed border-accent/50"
          />
        ))}
      </ul>
      <Loading label="Loading documents." />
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
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h2 className="font-document text-3xl font-semibold sm:text-4xl">{title}</h2>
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
    return <p className="max-w-prose text-muted">{empty}</p>;
  }
  return (
    <ul className={GRID}>
      {documents.map((document, index) => (
        <Sheet key={document.id} document={document} order={index} />
      ))}
    </ul>
  );
}

function Sheet({
  document,
  order,
}: {
  document: DocumentSummary;
  order: number;
}) {
  const { id, title, owner, access, updatedAt } = document;
  const [content, setContent] = useState<TiptapDoc>();

  return (
    <li
      style={{ "--order": order } as CSSProperties}
      className="group relative animate-lay-down"
    >
      <div className="relative transition duration-300 ease-out group-hover:-translate-y-1.5">
        <PageSheet
          documentId={id}
          className="aspect-4/5 transition-shadow duration-300 ease-out group-hover:shadow-lifted"
        >
          <SheetPreview documentId={id} onLoad={setContent} />
        </PageSheet>
        {access !== "owner" && (
          <span
            aria-hidden
            style={{ backgroundColor: personColor(owner) }}
            className="absolute top-6 left-full grid h-9 w-4 place-items-center sm:w-5 rounded-r-sm text-sm font-semibold text-ink"
          >
            {owner.name.charAt(0)}
          </span>
        )}
      </div>
      <Link
        href={`/documents/${id}`}
        onClick={() => content && setOpening(id, content)}
        // Stretched over the sheet, so that all of it can be clicked.
        className="mt-4 line-clamp-2 font-document text-lg leading-snug font-semibold after:absolute after:inset-0"
      >
        {title}
      </Link>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        {access !== "owner" && (
          <>
            <span>Owned by {owner.name}</span>
            <Badge>{ROLE_LABELS[access]}</Badge>
          </>
        )}
        <time dateTime={updatedAt}>Updated {formatRelativeTime(updatedAt)}</time>
      </div>
    </li>
  );
}
