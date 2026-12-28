"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type ChangeEvent } from "react";
import { createDocument, errorMessage, importDocument } from "@/client/api";
import { Button } from "@/components/ui/button";
import { IMPORT_EXTENSIONS, type DocumentDetail } from "@/shared/contract";
import { IMPORT_LIMITS, importProblem } from "./import-file";

export function DocumentActions() {
  const router = useRouter();
  const [busy, setBusy] = useState<"creating" | "importing">();
  const [error, setError] = useState<string>();
  // State updates too late to stop the second click of a double click.
  const started = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const limitsId = useId();

  async function open(
    action: "creating" | "importing",
    make: () => Promise<DocumentDetail>,
  ) {
    if (started.current) return;
    started.current = true;
    setBusy(action);
    setError(undefined);
    try {
      const document = await make();
      router.push(`/documents/${document.id}`);
    } catch (error) {
      setError(errorMessage(error));
      setBusy(undefined);
      started.current = false;
    }
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Otherwise choosing the same file again would not fire a change event.
    event.target.value = "";
    if (!file) return;
    const problem = importProblem(file);
    if (problem) setError(problem);
    else void open("importing", () => importDocument(file));
  }

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <div className="flex flex-wrap gap-3">
        <input
          ref={fileInput}
          type="file"
          aria-label="File to import"
          accept={IMPORT_EXTENSIONS.join(",")}
          onChange={chooseFile}
          hidden
        />
        <Button
          aria-describedby={limitsId}
          disabled={busy !== undefined}
          onClick={() => fileInput.current?.click()}
        >
          {busy === "importing" ? "Importing file" : "Import file"}
        </Button>
        <Button
          variant="primary"
          disabled={busy !== undefined}
          onClick={() => open("creating", () => createDocument())}
        >
          {busy === "creating" ? "Creating document" : "New document"}
        </Button>
      </div>
      <p id={limitsId} className="max-w-prose text-sm text-balance text-muted sm:text-right">
        {IMPORT_LIMITS}
      </p>
      {error && (
        <p role="alert" className="text-sm text-alert">
          {error}
        </p>
      )}
    </div>
  );
}
