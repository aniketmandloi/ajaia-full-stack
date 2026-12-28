import { expect, test } from "vitest";
import { alice, bob, carol } from "@/server/db/seed";
import { login, request } from "@/server/testing";
import { errorResponseSchema, shareResponseSchema, sharesResponseSchema } from "@/shared/contract";
import { POST } from "../../route";
import { GET } from "./route";
import { PUT } from "./[userId]/route";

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
