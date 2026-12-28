"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { User } from "@/shared/contract";
import { SharePanel } from "./share-panel";

export function ShareButton({
  documentId,
  owner,
}: {
  documentId: string;
  owner: User;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="primary"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        Share
      </Button>
      <dialog
        ref={dialog}
        aria-label="Share document"
        onClose={() => setOpen(false)}
        className="paper m-auto w-[calc(100%-2rem)] max-w-lg p-6 shadow-lifted backdrop:bg-mat/75 sm:p-9"
      >
        {/* Mounted only while open, so it always loads current data. */}
        {open && <SharePanel documentId={documentId} owner={owner} />}
        <div className="mt-8 flex justify-end">
          <Button onClick={() => dialog.current?.close()}>Done</Button>
        </div>
      </dialog>
    </>
  );
}
