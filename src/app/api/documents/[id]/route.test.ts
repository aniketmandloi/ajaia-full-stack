import { expect, test } from "vitest";
import { shares } from "@/server/db/schema";
import { alice, bob, carol } from "@/server/db/seed";
import { database } from "@/server/db/testing";
import { login, request } from "@/server/testing";
import { errorResponseSchema, MAX_CONTENT_BYTES } from "@/shared/contract";
import { POST } from "../route";
import { GET, PATCH } from "./route";

const content = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Title" }] },
    { type: "bulletList", content: [
      { type: "listItem", content: [
        { type: "paragraph", content: [
          { type: "text", text: "Item", marks: [{ type: "bold" }, { type: "italic" }, { type: "underline" }] },
        ] },
      ] },
    ] },
  ],
};

async function setup() {
  const owner = await login(alice);
  const { document } = await (await POST(request("POST", owner, {}))).json();
  const id = document.id;
  const context = { params: Promise.resolve({ id }) };
  return {
    owner, id,
    patch: (cookie: string, data: unknown) => PATCH(request("PATCH", cookie, data), context),
    open: () => GET(request("GET", owner), context),
  };
}

test("only owner and editor can rename and save, rename preserves version", async () => {
  const { owner, id, patch, open } = await setup();
  const editor = await login(bob);
  const viewer = await login(carol);
  for (const [status, role] of [[404, null], [403, "viewer"]] as const) {
    if (role) await database.insert(shares).values({ documentId: id, userId: carol, role });
    expect((await patch(viewer, { title: "New" })).status).toBe(status);
    expect((await patch(viewer, { version: 1, content })).status).toBe(status);
  }
  await database.insert(shares).values({ documentId: id, userId: bob, role: "editor" });
  let version = 1;
  for (const cookie of [owner, editor]) {
    const title = "Revision " + version;
    const renamed = await patch(cookie, { title });
    expect((await renamed.json()).document).toMatchObject({ title, version });
    expect((await patch(cookie, { content, version })).status).toBe(200);
    version++;
    expect((await (await open()).json()).document).toMatchObject({ content, version, title });
  }
});

test("only the winning save persists", async () => {
  const { owner, patch, open } = await setup();
  const alternate = { type: "doc", content: [{ type: "horizontalRule" }] };
  const results = await Promise.all([content, alternate].map((value) =>
    patch(owner, { version: 1, content: value }),
  ));
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  const winner = await results.find((r) => r.ok)!.json();
  expect(await (await open()).json()).toEqual(winner);
});

test("bad params, blank titles, unknown nodes and oversized content use contract errors", async () => {
  const { owner, patch } = await setup();
  for (const response of [
    await GET(request("GET", owner), { params: Promise.resolve({ id: "invalid" }) }),
    await patch(owner, { title: " " }),
    await patch(owner, { version: 1, content: { type: "doc", content: [{ type: "unknown" }] } }),
  ]) {
    expect(response.status).toBe(400);
    expect(errorResponseSchema.parse(await response.json()).error.code).toBe("validation_failed");
  }
  const huge = { ...content, extra: "é".repeat(MAX_CONTENT_BYTES / 2) };
  expect((await patch(owner, { version: 1, content: huge })).status).toBe(413);
});
