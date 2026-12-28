import { getSchema } from "@tiptap/core";
import { DOMSerializer } from "@tiptap/pm/model";
import type { TiptapDoc } from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";

const schema = getSchema(editorExtensions);
const serializer = DOMSerializer.fromSchema(schema);

/** The document as plain elements, without starting an editor. */
export function renderContent(content: TiptapDoc) {
  return serializer.serializeFragment(schema.nodeFromJSON(content).content);
}
