import type { JSONContent } from "@tiptap/core";
import { generateJSON } from "@tiptap/html/server";
import mammoth from "mammoth";
import { marked } from "marked";
import {
  DEFAULT_TITLE, IMPORT_EXTENSIONS, MAX_IMPORT_BYTES, MAX_TITLE_LENGTH,
  tiptapDocSchema, type TiptapDoc,
} from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";
import { ApiError } from "./http";

function plainText(text: string): TiptapDoc {
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n(?:[ \t]*\n)+/);
  return {
    type: "doc",
    content: paragraphs.map((paragraph) => {
      const content: JSONContent[] = [];
      for (const [index, line] of paragraph.split("\n").entries()) {
        if (index) content.push({ type: "hardBreak" });
        if (line) content.push({ type: "text", text: line });
      }
      return { type: "paragraph", content };
    }),
  };
}

async function convert(file: File, extension: string) {
  if (extension === ".txt") return plainText(await file.text());
  const html = extension === ".md"
    ? await marked.parse(await file.text())
    : (await mammoth.convertToHtml(
        { buffer: Buffer.from(await file.arrayBuffer()) },
        {
          styleMap: ["u => u"],
          includeEmbeddedStyleMap: false,
          convertImage: mammoth.images.imgElement(async () => ({ src: "" })),
        },
      )).value;
  return tiptapDocSchema.parse(generateJSON(html, editorExtensions));
}

export async function importFile(file: File) {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new ApiError("file_too_large", "The uploaded file is too large.");
  }
  const extension = IMPORT_EXTENSIONS.find((ext) => file.name.toLowerCase().endsWith(ext));
  if (!extension) throw new ApiError("unsupported_file_type", "Unsupported file type.");
  const name = file.name.slice(0, -extension.length).trim();
  const title = name.slice(0, MAX_TITLE_LENGTH).replace(/[\uD800-\uDBFF]$/, "").trimEnd() || DEFAULT_TITLE;
  try {
    return { title, content: await convert(file, extension) };
  } catch {
    throw new ApiError("validation_failed", `Could not read this ${extension} file.`);
  }
}
