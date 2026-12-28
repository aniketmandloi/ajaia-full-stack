import type { NextRequest } from "next/server";
import { handle } from "@/server/http";
import { listShares, requireOwner } from "@/server/shares";
import { documentParamsSchema } from "@/shared/contract";

export function GET(request: NextRequest, context: RouteContext<"/api/documents/[id]/shares">) {
  return handle(async () => {
    const { id } = documentParamsSchema.parse(await context.params);
    await requireOwner(request, id);
    return Response.json({ shares: await listShares(id) });
  });
}
