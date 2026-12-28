import { getSchema } from "@tiptap/core";
import { expect, test } from "vitest";
import { alice, bob, carol } from "@/server/db/seed";
import { shares } from "@/server/db/schema";
import { database } from "@/server/db/testing";
import { login, request } from "@/server/testing";
import { DEFAULT_TITLE, documentListResponseSchema, documentResponseSchema } from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";
import { GET as open } from "./[id]/route";
import { GET, POST } from "./route";

test("create and list newest first without content", async () => {
  const owner = await login(alice);
  const response = await POST(request("POST", owner, {}));
  expect(response.status).toBe(201);
  const { document } = documentResponseSchema.parse(await response.json());
  expect(document).toMatchObject({ title: DEFAULT_TITLE, access: "owner", version: 1 });
  getSchema(editorExtensions).nodeFromJSON(document.content).check();
  const list = await (await GET(request("GET", owner))).json();
  documentListResponseSchema.parse(list);
  expect(list.owned[0].id).toBe(document.id);
  expect(list.owned[0]).not.toHaveProperty("content");
  expect(list.shared).toEqual([]);
});

test("open as owner, editor or viewer and hide inaccessible documents", async () => {
  const list = await (await GET(request("GET", await login(bob)))).json();
  expect(list.shared).toHaveLength(1);
  const id = list.shared[0].id;
  const context = { params: Promise.resolve({ id }) };
  const read = async (user: string) => open(request("GET", await login(user)), context);
  expect((await read(carol)).status).toBe(404);
  await database.insert(shares).values({ documentId: id, userId: carol, role: "viewer" });
  for (const [user, access] of [[alice, "owner"], [bob, "editor"], [carol, "viewer"]]) {
    const response = await read(user);
    expect(documentResponseSchema.parse(await response.json()).document.access).toBe(access);
  }
});
