import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { documents, shares, users } from "./schema";

export const alice = "00000000-0000-0000-0000-000000000001";
export const bob = "00000000-0000-0000-0000-000000000002";
export const carol = "00000000-0000-0000-0000-000000000003";
const welcome = "00000000-0000-0000-0000-000000000004";

export async function seed(database: PgDatabase<PgQueryResultHKT>) {
  await database.transaction(async (tx) => {
    await tx.insert(users).values([
      { id: alice, name: "Alice", email: "alice@example.com" },
      { id: bob, name: "Bob", email: "bob@example.com" },
      { id: carol, name: "Carol", email: "carol@example.com" },
    ]).onConflictDoNothing();

    const created = await tx.insert(documents).values({
      id: welcome,
      ownerId: alice,
      title: "Welcome to Ajaia Docs",
      content: { type: "doc", content: [{ type: "paragraph" }] },
    }).onConflictDoNothing().returning();

    // Respect a later revocation when the seed is run again.
    if (created.length) {
      await tx.insert(shares).values({ documentId: welcome, userId: bob, role: "editor" });
    }
  });
}
