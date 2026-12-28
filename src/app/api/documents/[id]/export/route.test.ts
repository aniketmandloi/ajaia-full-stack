import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { documents, shares } from "@/server/db/schema";
import { alice, carol } from "@/server/db/seed";
import { database } from "@/server/db/testing";
import { login, request } from "@/server/testing";
import { POST } from "../../route";
import { GET } from "./route";

async function setup(title = "Notes") {
  const { document } = await (await POST(request("POST", await login(alice), { title }))).json();
  const context = { params: Promise.resolve({ id: document.id as string }) };
  return {
    id: document.id as string,
    download: (cookie: string) => GET(request("GET", cookie), context),
  };
}

test("anyone who can read the document can export it", async () => {
  const { id, download } = await setup();
  await database.update(documents).set({
    content: { type: "doc", content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Plan" }] },
    ] },
  }).where(eq(documents.id, id));
  const viewer = await login(carol);

  expect((await download("")).status).toBe(401);
  expect((await download(viewer)).status).toBe(404);
  await database.insert(shares).values({ documentId: id, userId: carol, role: "viewer" });
  const response = await download(viewer);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
  expect(await response.text()).toBe("## Plan");
});

test("any title gives a valid file name header", async () => {
  const title = `"Q1" a/b\r\nX-Injected: 1 (50%) d'été 計画 🚀`;
  const { download } = await setup(title);
  const response = await download(await login(alice));
  const header = response.headers.get("content-disposition")!;
  expect(header).toMatch(/^attachment; filename="document\.md"; filename\*=UTF-8''[\w%.!~-]+$/);
  expect(decodeURIComponent(header.split("''")[1])).toBe(`${title}.md`);
  expect(response.headers.has("x-injected")).toBe(false);
});
