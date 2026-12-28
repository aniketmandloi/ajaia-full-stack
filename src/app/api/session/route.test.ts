import { expect, test, vi } from "vitest";
import { alice, bob } from "@/server/db/seed";
import { login, request } from "@/server/testing";
import { errorResponseSchema, sessionResponseSchema, usersResponseSchema } from "@/shared/contract";
import { GET as list } from "../users/route";
import { DELETE, GET, POST } from "./route";

test("list, sign in, restore session and clear cookie", async () => {
  const { users } = usersResponseSchema.parse(await (await list()).json());
  expect(users.map((user) => user.name)).toEqual(["Alice", "Bob", "Carol"]);
  const response = await POST(request("POST", "", { userId: alice }));
  expect(sessionResponseSchema.parse(await response.json()).user).toEqual(users[0]);
  const header = response.headers.get("set-cookie")!;
  expect(header).toMatch(/HttpOnly/i);
  expect(header).toMatch(/SameSite=lax/i);
  const restored = await GET(request("GET", header.split(";")[0]));
  expect(await restored.json()).toEqual({ user: users[0] });
  expect(DELETE().headers.get("set-cookie")).toContain("Max-Age=0");
});

test("reject missing, tampered and expired sessions", async () => {
  const cookie = await login(alice);
  for (const value of ["", cookie.replace(alice, bob), cookie + "x"]) {
    expect((await GET(request("GET", value))).status).toBe(401);
  }
  vi.useFakeTimers();
  try {
    vi.setSystemTime(Date.now() + 8 * 86400000);
    expect((await GET(request("GET", cookie))).status).toBe(401);
  } finally {
    vi.useRealTimers();
  }
});

test("login rejects unknown ids", async () => {
  const response = await POST(request("POST", "", { userId: crypto.randomUUID() }));
  expect(response.status).toBe(404);
  expect(errorResponseSchema.parse(await response.json()).error.code).toBe("not_found");
});
