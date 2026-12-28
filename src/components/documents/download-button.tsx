"use client";

import { useState } from "react";
import { errorMessage, exportDocument } from "@/client/api";
import { Button } from "@/components/ui/button";

export function DownloadButton({
  documentId,
  saveAll,
}: {
  documentId: string;
  /** Saves pending edits, and returns whether that worked. */
  saveAll: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function download() {
    setBusy(true);
    setError(undefined);
    try {
      if (await saveAll()) saveFile(await exportDocument(documentId));
      else {
        setError("Not downloaded, because your latest changes are not saved.");
      }
    } catch (error) {
      setError(`Could not download the document. ${errorMessage(error)}`);
    }
    setBusy(false);
  }

  return (
    <>
      <Button disabled={busy} onClick={download}>
        Download as Markdown
      </Button>
      {error && (
        <p role="alert" className="order-last basis-full text-sm text-alert">
          {error}
        </p>
      )}
    </>
  );
}

function saveFile(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Some browsers read the file only after this task has finished.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
