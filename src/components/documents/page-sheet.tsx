import type { ReactNode } from "react";

/** The sheet a document lies on, in the list and on the document page. */
export function PageSheet({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div className={`paper shadow-sheet ${className}`}>{children}</div>
  );
}

export const FULL_PAGE = "mx-auto mt-5 mb-16 min-h-[75vh] max-w-3xl px-6 py-8 sm:p-16";
