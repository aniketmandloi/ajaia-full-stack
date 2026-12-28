import { IMPORT_EXTENSIONS, MAX_IMPORT_BYTES } from "@/shared/contract";

const types = new Intl.ListFormat("en", { type: "disjunction" }).format(
  IMPORT_EXTENSIONS,
);
const maxSize = `${MAX_IMPORT_BYTES / 1024 / 1024} MB`;

export const IMPORT_LIMITS = `Import ${types} files up to ${maxSize}. Images are left out and tables become plain text.`;

/** Quick feedback before uploading. The server checks again and decides. */
export function importProblem(file: File) {
  const name = file.name.toLowerCase();
  if (!IMPORT_EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return `"${file.name}" cannot be imported. Choose a ${types} file.`;
  }
  if (file.size > MAX_IMPORT_BYTES) {
    return `"${file.name}" is too large. Files can be up to ${maxSize}.`;
  }
}
