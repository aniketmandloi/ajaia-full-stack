import type { NextRequest } from "next/server";
import { requireDocument } from "@/server/documents";
import { handle } from "@/server/http";
import { requireUser } from "@/server/session";
import { documentParamsSchema } from "@/shared/contract";

type Context = RouteContext<"/api/documents/[id]">;

export function GET(request: NextRequest, context: Context) {
  return handle(async () => {
    const user = await requireUser(request);
    const { id } = documentParamsSchema.parse(await context.params);
    const document = await requireDocument(user.id, id);
    return Response.json({ document });
  });
}
