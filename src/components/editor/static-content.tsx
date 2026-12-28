"use client";

import { useLayoutEffect, useRef } from "react";
import type { TiptapDoc } from "@/shared/contract";
import { renderContent } from "./render-content";

/** Looks like the editor, for the moments before it is ready. */
export function StaticContent({ content }: { content: TiptapDoc }) {
  const element = useRef<HTMLDivElement>(null);

  // Before painting, so that there is never an empty sheet in between.
  useLayoutEffect(() => {
    element.current!.replaceChildren(renderContent(content));
  }, [content]);

  return <div ref={element} aria-hidden inert className="document-content" />;
}
