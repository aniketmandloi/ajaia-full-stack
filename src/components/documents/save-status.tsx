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
    <span
      className={`flex shrink-0 items-center gap-1.5 text-sm transition-colors duration-300 ${ok ? "text-muted" : "text-alert"}`}
    >
      {ok && <SaveMark saving={status.state === "saving"} />}
      {LABELS[status.state]}
    </span>
  );
}

/** A line being written, which becomes a tick. */
function SaveMark({ saving }: { saving: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="size-4 fill-none stroke-current stroke-2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        // Another path, not a change of this one, so that it is drawn anew.
        key={String(saving)}
        d={saving ? "M2.5 9c2-4 3 3 5 0s3 3 6-1" : "m3 8.5 3.5 3.5L13 4.5"}
        pathLength={1}
        strokeDasharray={1}
        className={saving ? "animate-write" : "animate-draw"}
      />
    </svg>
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
      className="sticky bottom-3 animate-appear z-10 mx-3 flex max-w-3xl flex-wrap items-center justify-between gap-4 rounded-lg border-l-4 border-alert bg-ink px-5 py-4 shadow-lifted sm:mx-auto"
    >
      <p className="flex-1 basis-60">{children}</p>
      {action}
    </div>
  );
}
