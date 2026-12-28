import { expect, test } from "vitest";
import { documents, shares, users } from "./schema";
import { alice, bob, seed } from "./seed";
import { database } from "./testing";

test("seeding again preserves edits and revoked access", async () => {
  const [doc] = await database.select().from(documents);
  expect(doc).toMatchObject({ ownerId: alice, version: 1 });
  expect(await database.select().from(shares)).toEqual([
    { documentId: doc.id, userId: bob, role: "editor" },
  ]);
  await database.update(documents).set({ title: "Edited" });
  await database.delete(shares);
  await seed(database);
  expect(await database.select().from(users)).toHaveLength(3);
  expect(await database.select().from(documents)).toEqual([{ ...doc, title: "Edited" }]);
  expect(await database.select().from(shares)).toEqual([]);
});
