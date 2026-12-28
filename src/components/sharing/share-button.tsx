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
  const [timesOpened, setTimesOpened] = useState(0);

  return (
    <>
      <Button
        variant="primary"
        onClick={() => {
          setTimesOpened((times) => times + 1);
          dialog.current?.showModal();
        }}
      >
        Share
      </Button>
      <dialog
        ref={dialog}
        aria-label="Share document"
        className="paper dialog-motion m-auto w-[calc(100%-2rem)] max-w-lg p-6 shadow-lifted backdrop:bg-mat/75 sm:p-9"
      >
        {/* A new panel each time, so it always loads current data. The old one
            stays until then, because the dialog is still visible as it closes. */}
        {timesOpened > 0 && (
          <SharePanel key={timesOpened} documentId={documentId} owner={owner} />
        )}
        <div className="mt-8 flex justify-end">
          <Button onClick={() => dialog.current?.close()}>Done</Button>
        </div>
      </dialog>
    </>
  );
}
