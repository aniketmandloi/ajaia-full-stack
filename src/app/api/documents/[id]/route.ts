import type { NextRequest } from "next/server";
import { requireDocument } from "@/server/documents";
import { body, handle } from "@/server/http";
import { requireUser } from "@/server/session";
import { updateDocument } from "@/server/update-document";
import { documentParamsSchema, updateDocumentRequestSchema } from "@/shared/contract";

type Context = RouteContext<"/api/documents/[id]">;

export function GET(request: NextRequest, context: Context) {
  return handle(async () => {
    const user = await requireUser(request);
    const { id } = documentParamsSchema.parse(await context.params);
    const document = await requireDocument(user.id, id);
    return Response.json({ document });
  });
}

export function PATCH(request: NextRequest, context: Context) {
  return handle(async () => {
    const user = await requireUser(request);
    const { id } = documentParamsSchema.parse(await context.params);
    const change = updateDocumentRequestSchema.parse(await body(request));
    const document = await updateDocument(user.id, id, change);
    return Response.json({ document });
  });
}
