"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createDocument, errorMessage } from "@/client/api";
import { Button } from "@/components/ui/button";

export function NewDocumentButton() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string>();
  // State updates too late to stop the second click of a double click.
  const started = useRef(false);

  async function create() {
    if (started.current) return;
    started.current = true;
    setCreating(true);
    setError(undefined);
    try {
      const document = await createDocument();
      router.push(`/documents/${document.id}`);
    } catch (error) {
      setError(errorMessage(error));
      setCreating(false);
      started.current = false;
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {error && (
        <p role="alert" className="text-sm text-alert">
          {error}
        </p>
      )}
      <Button variant="primary" onClick={create} disabled={creating}>
        {creating ? "Creating document" : "New document"}
      </Button>
    </div>
  );
}
