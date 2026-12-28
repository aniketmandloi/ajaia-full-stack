"use client";

import { useEffect, useRef } from "react";
import { getDocument } from "@/client/api";
import type { TiptapDoc } from "@/shared/contract";

/**
 * The top of a document in miniature. Its sizes are fractions of the sheet's
 * width (cqw), so it has the proportions of the page in the editor.
 */
export function SheetPreview({
  documentId,
  onLoad,
}: {
  documentId: string;
  onLoad: (content: TiptapDoc) => void;
}) {
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = page.current!;
    let active = true;
    async function load() {
      try {
        const [{ content }, { renderContent }] = await Promise.all([
          getDocument(documentId),
          import("@/components/editor/render-content"),
        ]);
        if (!active) return;
        element.replaceChildren(renderContent(content));
        onLoad(content);
      } catch {
        // The sheet stays blank. Opening the document explains what is wrong.
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [documentId, onLoad]);

  return (
    <div className="@container size-full overflow-hidden" aria-hidden inert>
      <div
        ref={page}
        className="document-content p-[8.33cqw] text-[2.21cqw] transition-opacity duration-500 empty:opacity-0"
      />
    </div>
  );
}
