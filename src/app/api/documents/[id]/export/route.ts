import type { NextRequest } from "next/server";
import { requireDocument } from "@/server/documents";
import { attachment, toMarkdown } from "@/server/export-markdown";
import { handle } from "@/server/http";
import { requireUser } from "@/server/session";
import { documentParamsSchema } from "@/shared/contract";

export function GET(request: NextRequest, context: RouteContext<"/api/documents/[id]/export">) {
  return handle(async () => {
    const user = await requireUser(request);
    const { id } = documentParamsSchema.parse(await context.params);
    const { title, content } = await requireDocument(user.id, id);
    return new Response(toMarkdown(content), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": attachment(`${title}.md`),
      },
    });
  });
}
