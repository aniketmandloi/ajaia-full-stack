import type { TiptapDoc } from "@/shared/contract";

let opening: { id: string; content: TiptapDoc } | undefined;

/**
 * Remembers what a clicked preview showed, so that the page it opens can show
 * the same until the document has loaded. For display only: it may be old.
 */
export function setOpening(id: string, content: TiptapDoc) {
  opening = { id, content };
}

export function getOpening(id: string) {
  return opening?.id === id ? opening.content : undefined;
}

/** Called once the server has decided what this user may see. */
export function clearOpening() {
  opening = undefined;
}
