import type { NextRequest } from "next/server";
import { body, handle } from "@/server/http";
import { grant, requireOwner } from "@/server/shares";
import { putShareRequestSchema, shareParamsSchema } from "@/shared/contract";

type Context = RouteContext<"/api/documents/[id]/shares/[userId]">;

export function PUT(request: NextRequest, context: Context) {
  return handle(async () => {
    const { id, userId } = shareParamsSchema.parse(await context.params);
    const owner = await requireOwner(request, id);
    const { role } = putShareRequestSchema.parse(await body(request));
    const share = await grant(id, owner.id, userId, role);
    return Response.json({ share });
  });
}
