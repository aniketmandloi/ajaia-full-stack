import { NextRequest } from "next/server";
import { afterAll, vi } from "vitest";
import { POST } from "@/app/api/session/route";
import { database } from "./db/testing";

vi.mock("@/server/db", () => ({ db: () => database }));
vi.stubEnv("SESSION_SECRET", "test session secret");
afterAll(() => { vi.unstubAllEnvs(); });

export function request(method: string, cookie = "", data?: unknown) {
  return new NextRequest("http://localhost/api", {
    method,
    headers: { cookie },
    body: JSON.stringify(data),
  });
}

export async function login(userId: string) {
  const response = await POST(request("POST", "", { userId }));
  if (!response.ok) throw new Error("Test login failed");
  return response.headers.get("set-cookie")!.split(";")[0];
}
