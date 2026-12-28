import type { NextRequest } from "next/server";
import { validateContent } from "@/server/content";
import { createDocument } from "@/server/documents";
import { ApiError, handle } from "@/server/http";
import { importFile } from "@/server/import-file";
import { requireUser } from "@/server/session";
import { IMPORT_FILE_FIELD } from "@/shared/contract";

export function POST(request: NextRequest) {
  return handle(async () => {
    const owner = await requireUser(request);
    const form = await request.formData().catch(() => null);
    const file = form?.get(IMPORT_FILE_FIELD);
    if (!(file instanceof File)) {
      throw new ApiError("validation_failed", "Choose a file to import.");
    }
    const { title, content } = await importFile(file);
    validateContent(content, "import");
    const document = await createDocument(owner, title, content);
    return Response.json({ document }, { status: 201 });
  });
}
