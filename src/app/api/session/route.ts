import { type NextRequest, NextResponse } from "next/server";
import { ApiError, body, handle } from "@/server/http";
import { cookie, findUser, requireUser, sessionCookie } from "@/server/session";
import { createSessionRequestSchema } from "@/shared/contract";

export function GET(request: NextRequest) {
  return handle(async () => Response.json({ user: await requireUser(request) }));
}

export function POST(request: NextRequest) {
  return handle(async () => {
    const { userId } = createSessionRequestSchema.parse(await body(request));
    const user = await findUser(userId);
    if (!user) throw new ApiError("not_found", "User not found.");
    const response = NextResponse.json({ user });
    response.cookies.set(sessionCookie(user.id));
    return response;
  });
}

export function DELETE() {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set({ ...cookie, value: "", maxAge: 0 });
  return response;
}
