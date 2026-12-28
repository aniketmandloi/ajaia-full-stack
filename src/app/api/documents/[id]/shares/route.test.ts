import { expect, test } from "vitest";
import { alice, bob, carol } from "@/server/db/seed";
import { login, request } from "@/server/testing";
import { errorResponseSchema, shareResponseSchema, sharesResponseSchema } from "@/shared/contract";
import { GET as open, PATCH } from "../route";
import { GET as list, POST } from "../../route";
import { GET } from "./route";
import { DELETE, PUT } from "./[userId]/route";

async function setup() {
  const owner = await login(alice);
  const guest = await login(bob);
  const { document } = await (await POST(request("POST", owner, {}))).json();
  const id = document.id;
  const context = { params: Promise.resolve({ id }) };
  const target = (userId: string) => ({ params: Promise.resolve({ id, userId }) });
  const put = (cookie: string, userId: string, role: string) =>
    PUT(request("PUT", cookie, { role }), target(userId));
  return { owner, guest, document, context, target, put };
}

test("grants are idempotent and only the owner can list or change roles", async () => {
  const { owner, guest, context, put } = await setup();
  for (const [role, status] of [[null, 404], ["viewer", 403], ["editor", 403]] as const) {
    if (role) {
      await put(owner, bob, role);
      const response = await put(owner, bob, role);
      const { share } = shareResponseSchema.parse(await response.json());
      expect(share).toMatchObject({ role, user: { id: bob } });
      const result = await GET(request("GET", owner), context);
      expect(sharesResponseSchema.parse(await result.json()).shares).toEqual([share]);
    }
    expect((await GET(request("GET", guest), context)).status).toBe(status);
    expect((await put(guest, carol, "editor")).status).toBe(status);
    expect((await put(guest, bob, "editor")).status).toBe(status);
  }
});

test("rejects the owner, unknown users and invalid roles", async () => {
  const { owner, put } = await setup();
  for (const [user, role] of [[alice, "editor"], [crypto.randomUUID(), "viewer"], [bob, "owner"]]) {
    const response = await put(owner, user, role);
    expect(response.status).toBe(400);
    expect(errorResponseSchema.parse(await response.json()).error.code).toBe("validation_failed");
  }
});

test("Bob gains read access, then write access, then loses both", async () => {
  const { owner, guest, document, context, target, put } = await setup();
  const read = () => open(request("GET", guest), context);
  const save = () => PATCH(request("PATCH", guest, {
    content: document.content,
    version: document.version,
  }), context);
  const remove = (cookie: string) => DELETE(request("DELETE", cookie), target(bob));
  const shared = async () => (await (await list(request("GET", guest))).json()).shared;

  expect((await read()).status).toBe(404);
  expect((await remove(guest)).status).toBe(404);
  await put(owner, bob, "viewer");
  expect((await read()).status).toBe(200);
  expect(await shared()).toContainEqual(expect.objectContaining({ id: document.id, access: "viewer" }));
  expect((await save()).status).toBe(403);
  expect((await remove(guest)).status).toBe(403);

  await put(owner, bob, "editor");
  expect((await save()).status).toBe(200);
  expect((await remove(guest)).status).toBe(403);
  expect((await remove(owner)).status).toBe(204);
  expect((await remove(owner)).status).toBe(204);
  expect((await read()).status).toBe(404);
  expect((await save()).status).toBe(404);
  expect(await shared()).not.toContainEqual(expect.objectContaining({ id: document.id }));
});
