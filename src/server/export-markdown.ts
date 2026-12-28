import type { JSONContent } from "@tiptap/core";
import { MarkdownManager } from "@tiptap/markdown";
import type { TiptapDoc } from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";

/**
 * Tiptap escapes characters such as "*" anywhere, but not text that only means
 * something at the start of a line: "# a", "- a", "1. a", "---" or an indent.
 */
function escapeLineStarts(markdown: string) {
  return markdown
    .replace(/^[ \t]+/gm, "")
    .replace(/^(?=(?:#{1,6}|[-+])(?:\s|$)|[-=|:][-=|: \t]*$)/gm, "\\")
    .replace(/^(\d{1,9})(?=[.)](?:\s|$))/gm, "$1\\");
}

class Serializer extends MarkdownManager {
  renderNodeToMarkdown(node: JSONContent, ...rest: [JSONContent?, number?, number?]) {
    const markdown = super.renderNodeToMarkdown(node, ...rest);
    return node.type === "paragraph" ? escapeLineStarts(markdown) : markdown;
  }
}

const serializer = new Serializer({ extensions: editorExtensions });

export function toMarkdown(content: TiptapDoc) {
  return serializer.serialize(content);
}

/** Titles can hold any character, and header values only Latin ones. */
export function attachment(fileName: string) {
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase(),
  );
  return `attachment; filename="document.md"; filename*=UTF-8''${encoded}`;
}
