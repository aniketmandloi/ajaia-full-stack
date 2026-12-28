import type { NextRequest } from "next/server";
import { body, handle } from "@/server/http";
import { grant, requireOwner, revoke } from "@/server/shares";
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

export function DELETE(request: NextRequest, context: Context) {
  return handle(async () => {
    const { id, userId } = shareParamsSchema.parse(await context.params);
    await requireOwner(request, id);
    await revoke(id, userId);
    return new Response(null, { status: 204 });
  });
}
