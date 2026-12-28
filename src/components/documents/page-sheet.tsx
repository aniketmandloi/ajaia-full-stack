import { ViewTransition, type ReactNode } from "react";

/**
 * The sheet a document lies on. In the list and on the document page it carries
 * the same name, so opening a document makes its sheet grow into the page.
 */
export function PageSheet({
  documentId,
  className,
  children,
}: {
  documentId: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <ViewTransition name={`sheet-${documentId}`} share="sheet" default="none">
      <div className={`paper shadow-sheet ${className}`}>{children}</div>
    </ViewTransition>
  );
}

export const FULL_PAGE = "mx-auto mt-5 mb-16 min-h-[75vh] max-w-3xl px-6 py-8 sm:p-16";
