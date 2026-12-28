import type { Extensions } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";

/**
 * The document format. The browser editor and the server's validation, import
 * and export must all use this list, or content accepted by one is dropped or
 * rejected by another.
 */
export const editorExtensions: Extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
];
