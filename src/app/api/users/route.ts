import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { handle } from "@/server/http";

export function GET() {
  return handle(async () => {
    const list = await db().select().from(users).orderBy(users.name);
    return Response.json({ users: list });
  });
}
