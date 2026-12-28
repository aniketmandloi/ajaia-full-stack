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
import { useResource } from "@/client/use-resource";
import { DocumentEditor } from "@/components/editor/document-editor";
import { ShareButton } from "@/components/sharing/share-button";
import { Badge } from "@/components/ui/badge";
import { LoadError, Loading } from "@/components/ui/status";
import type { DocumentDetail } from "@/shared/contract";
import { DownloadButton } from "./download-button";
import { SaveProblem, SaveStatusLabel } from "./save-status";
import { TitleField } from "./title-field";

export function DocumentPage({ id }: { id: string }) {
  const load = useCallback(() => getDocument(id), [id]);
  const { resource, retry } = useResource(load);

  if (resource.status === "ready") {
    return <LoadedDocument initial={resource.data} onReload={retry} />;
  }
  if (resource.status === "loading") {
    return (
      <main className="px-5 sm:px-8">
        <Loading label="Opening document." />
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
      <h1 className="text-xl font-semibold">Document not available</h1>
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
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-page px-5 pt-4 pb-2 sm:px-8">
        <div className="min-w-0 flex-1 basis-60">
          <TitleField
            title={initial.title}
            editable={canEdit}
            onRename={rename}
          />
          {initial.access !== "owner" && (
            <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted">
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
