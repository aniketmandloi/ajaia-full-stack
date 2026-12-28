import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, test } from "vitest";
import { carol } from "@/server/db/seed";
import { login, request } from "@/server/testing";
import {
  documentResponseSchema, errorResponseSchema, IMPORT_FILE_FIELD,
  MAX_IMPORT_BYTES, MAX_TITLE_LENGTH,
} from "@/shared/contract";
import { GET } from "../[id]/route";
import { POST } from "./route";

function upload(cookie: string, file?: File) {
  const body = new FormData();
  if (file) body.set(IMPORT_FILE_FIELD, file);
  return POST(new NextRequest("http://localhost/api/documents/import", {
    method: "POST", headers: { cookie }, body,
  }));
}

test.each(["txt", "md", "docx"])("imports and reopens a .%s as the signed-in user", async (ext) => {
  const cookie = await login(carol);
  const data = await readFile("src/server/fixtures/format." + ext);
  const file = new File([data], "  My.notes ." + ext.toUpperCase());
  const response = await upload(cookie, file);
  expect(response.status).toBe(201);
  const { document } = documentResponseSchema.parse(await response.json());
  expect(document).toMatchObject({ owner: { id: carol }, access: "owner", title: "My.notes", version: 1 });
  const params = Promise.resolve({ id: document.id });
  const reopened = await GET(request("GET", cookie), { params });
  expect(await reopened.json()).toEqual({ document });
});

test.each(["txt", "md"])("accepts empty .%s and caps long titles", async (ext) => {
  const file = new File([], "X".repeat(MAX_TITLE_LENGTH + 1) + "." + ext);
  const response = await upload(await login(carol), file);
  const { document } = documentResponseSchema.parse(await response.json());
  expect(document.title).toHaveLength(MAX_TITLE_LENGTH);
  expect(document.content.content).toMatchObject([{ type: "paragraph" }]);
});

test("authenticates before accepting files and returns contract errors", async () => {
  expect((await upload("")).status).toBe(401);
  const cookie = await login(carol);
  for (const [file, status, code] of [
    [undefined, 400, "validation_failed"],
    [new File(["invalid"], "bad.docx"), 400, "validation_failed"],
    [new File([], "bad.pdf"), 415, "unsupported_file_type"],
    [new File([new Uint8Array(MAX_IMPORT_BYTES + 1)], "large.txt"), 413, "file_too_large"],
    [new File(["x\n".repeat(100000)], "lines.txt"), 400, "validation_failed"],
  ] as const) {
    const response = await upload(cookie, file);
    expect(response.status).toBe(status);
    const { error } = errorResponseSchema.parse(await response.json());
    expect(error.code).toBe(code);
    if (file?.name === "lines.txt") expect(error.message).toMatch(/too large/i);
  }
});
