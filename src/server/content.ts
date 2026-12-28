import { getSchema } from "@tiptap/core";
import { MAX_CONTENT_BYTES, type TiptapDoc } from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";
import { ApiError } from "./http";

const schema = getSchema(editorExtensions);

export function validateContent(content: TiptapDoc, source: "save" | "import") {
  if (Buffer.byteLength(JSON.stringify(content)) > MAX_CONTENT_BYTES) {
    throw new ApiError(
      source === "import" ? "validation_failed" : "file_too_large",
      "Document content is too large.",
    );
  }
  try {
    schema.nodeFromJSON(content).check();
  } catch {
    throw new ApiError("validation_failed", "Invalid document content.");
  }
}
