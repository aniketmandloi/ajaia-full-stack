import type { ReactNode } from "react";
import type { SaveStatus } from "@/client/autosave";
import { Button } from "@/components/ui/button";

const LABELS: Record<SaveStatus["state"], string> = {
  saved: "Saved",
  saving: "Saving...",
  failed: "Could not save",
  conflict: "Not saved",
  stopped: "Not saved",
};

export function SaveStatusLabel({ status }: { status: SaveStatus }) {
  const ok = status.state === "saved" || status.state === "saving";
  return (
    <span className={`shrink-0 text-sm ${ok ? "text-muted" : "text-alert"}`}>
      {LABELS[status.state]}
    </span>
  );
}

/** Stays in view while scrolling, because it is about losing work. */
export function SaveProblem({
  status,
  onRetry,
  onReload,
}: {
  status: SaveStatus;
  onRetry: () => void;
  onReload: () => void;
}) {
  switch (status.state) {
    case "failed":
      return (
        <Notice action={<Button onClick={onRetry}>Try again</Button>}>
          Your latest changes are not saved. {status.message}
        </Notice>
      );
    case "conflict":
      return (
        <Notice action={<Button onClick={onReload}>Load latest</Button>}>
          Someone else changed this document, so your latest changes are not
          saved. Copy anything you want to keep, then load the latest version.
        </Notice>
      );
    case "stopped":
      return (
        <Notice>
          Your latest changes are not saved. {status.message} Copy anything you
          want to keep.
        </Notice>
      );
    default:
      return null;
  }
}

function Notice({
  action,
  children,
}: {
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-4 border-t-2 border-alert bg-page px-5 py-4 sm:px-8"
    >
      <p className="max-w-prose">{children}</p>
      {action}
    </div>
  );
}
