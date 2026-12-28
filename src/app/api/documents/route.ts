import type { NextRequest } from "next/server";
import { createDocument, listDocuments } from "@/server/documents";
import { body, handle } from "@/server/http";
import { requireUser } from "@/server/session";
import { createDocumentRequestSchema } from "@/shared/contract";

export function GET(request: NextRequest) {
  return handle(async () => {
    const user = await requireUser(request);
    return Response.json(await listDocuments(user.id));
  });
}

export function POST(request: NextRequest) {
  return handle(async () => {
    const user = await requireUser(request);
    const { title } = createDocumentRequestSchema.parse(await body(request));
    const document = await createDocument(user, title);
    return Response.json({ document }, { status: 201 });
  });
}
