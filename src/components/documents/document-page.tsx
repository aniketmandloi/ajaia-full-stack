"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { getDocument, renameDocument, saveContent } from "@/client/api";
import { Autosave } from "@/client/autosave";
import { clearOpening, getOpening } from "@/client/opening-document";
import { useResource } from "@/client/use-resource";
import { DocumentEditor } from "@/components/editor/document-editor";
import { StaticContent } from "@/components/editor/static-content";
import { ShareButton } from "@/components/sharing/share-button";
import { Badge } from "@/components/ui/badge";
import { PersonMark } from "@/components/ui/person-mark";
import { LoadError, Loading } from "@/components/ui/status";
import type { DocumentDetail } from "@/shared/contract";
import { DownloadButton } from "./download-button";
import { FULL_PAGE, PageSheet } from "./page-sheet";
import { SaveProblem, SaveStatusLabel } from "./save-status";
import { TitleField } from "./title-field";

export function DocumentPage({ id }: { id: string }) {
  const [preview] = useState(() => getOpening(id));
  const load = useCallback(() => getDocument(id).finally(clearOpening), [id]);
  const { resource, retry } = useResource(load);

  if (resource.status === "ready") {
    return <LoadedDocument initial={resource.data} onReload={retry} />;
  }
  if (resource.status === "loading") {
    return (
      <main className="px-3 sm:px-8">
        {/* Same places as in the loaded page, so that nothing jumps. */}
        <div className="h-34 sm:h-36" />
        <PageSheet documentId={id} className={FULL_PAGE}>
          {preview ? (
            <StaticContent content={preview} />
          ) : (
            <Loading label="Opening document." />
          )}
        </PageSheet>
      </main>
    );
  }
  return (
    <main className="px-5 sm:px-8">
      {/* A malformed id in the URL fails validation. */}
      {resource.code === "not_found" ||
      resource.code === "validation_failed" ? (
        <NotFound />
      ) : (
        <LoadError message={resource.message} onRetry={retry} />
      )}
    </main>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-prose py-16">
      <h1 className="font-document text-3xl font-semibold">Document not available</h1>
      <p className="mt-2 text-muted">
        This document does not exist or you do not have access.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block text-accent underline underline-offset-4"
      >
        Go to your documents
      </Link>
    </div>
  );
}

function LoadedDocument({
  initial,
  onReload,
}: {
  initial: DocumentDetail;
  onReload: () => void;
}) {
  const { id } = initial;
  const [autosave] = useState(
    () =>
      new Autosave(initial.version, (content, version) =>
        saveContent(id, content, version),
      ),
  );
  const status = useSyncExternalStore(
    autosave.subscribe,
    autosave.getStatus,
    autosave.getStatus,
  );

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (autosave.hasUnsavedChanges()) event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      autosave.flush();
    };
  }, [autosave]);

  // The file is named after the title, so a rename has to arrive first.
  const renaming = useRef<Promise<unknown>>(undefined);

  function rename(title: string) {
    const request = renameDocument(id, title);
    renaming.current = request.catch(() => {});
    return request;
  }

  async function saveAll() {
    await renaming.current;
    return autosave.finish();
  }

  const canEdit = initial.access !== "viewer";
  const halted = status.state === "conflict" || status.state === "stopped";

  return (
    <main className="flex-1">
      <div className="flex animate-appear flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 pt-2 pb-5 sm:min-h-25 sm:px-8">
        <Link
          href="/"
          aria-label="All documents"
          title="All documents"
          className="-ml-2 grid size-10 shrink-0 place-items-center rounded-md transition-colors duration-200 hover:bg-hover"
        >
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            className="size-5 fill-none stroke-current stroke-[1.8]"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 10H4M9 5l-5 5 5 5" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1 basis-60">
          <TitleField
            title={initial.title}
            editable={canEdit}
            onRename={rename}
          />
          {initial.access !== "owner" && (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
              <PersonMark user={initial.owner} className="size-5 text-xs" />
              Shared by {initial.owner.name}
              <Badge>{canEdit ? "Can edit" : "View only"}</Badge>
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {canEdit && <SaveStatusLabel status={status} />}
          <DownloadButton documentId={id} saveAll={saveAll} />
          {initial.access === "owner" && (
            <ShareButton documentId={id} owner={initial.owner} />
          )}
        </div>
      </div>
      <DocumentEditor
        documentId={id}
        content={initial.content}
        editable={canEdit && !halted}
        onChange={(content) => autosave.change(content)}
      />
      <SaveProblem
        status={status}
        onRetry={() => autosave.flush()}
        onReload={onReload}
      />
    </main>
  );
}
