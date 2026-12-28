import { describe, expect, it } from "vitest";
import {
  createDocumentRequestSchema,
  DEFAULT_TITLE,
  documentResponseSchema,
  errorResponseSchema,
  MAX_TITLE_LENGTH,
  updateDocumentRequestSchema,
} from "@/shared/contract";

const content = { type: "doc", content: [{ type: "paragraph" }] };

describe("createDocumentRequestSchema", () => {
  it("falls back to the default title", () => {
    expect(createDocumentRequestSchema.parse({})).toEqual({
      title: DEFAULT_TITLE,
    });
  });
});

describe("updateDocumentRequestSchema", () => {
  it("trims a new title", () => {
    expect(updateDocumentRequestSchema.parse({ title: "  Plan " })).toEqual({
      title: "Plan",
    });
  });

  it("accepts content with the version it was based on", () => {
    const body = { content, version: 3 };
    expect(updateDocumentRequestSchema.parse(body)).toEqual(body);
  });

  it.each([
    ["an empty body", {}],
    ["a blank title", { title: "   " }],
    ["a title over the limit", { title: "x".repeat(MAX_TITLE_LENGTH + 1) }],
    ["content without a version", { content }],
    ["title and content together", { title: "Plan", content, version: 1 }],
    ["content that is not a document", { content: "text", version: 1 }],
  ])("rejects %s", (_, body) => {
    expect(updateDocumentRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe("documentResponseSchema", () => {
  it("accepts a document with a hand-written seed id", () => {
    const id = "00000000-0000-0000-0000-000000000001";
    const body = {
      document: {
        id,
        title: "Plan",
        owner: { id, name: "Alice", email: "alice@example.com" },
        access: "owner",
        updatedAt: new Date(0).toISOString(),
        content,
        version: 1,
      },
    };
    expect(documentResponseSchema.parse(body)).toEqual(body);
  });
});

describe("errorResponseSchema", () => {
  it("accepts known codes only", () => {
    const error = (code: string) => ({ error: { code, message: "No" } });
    expect(errorResponseSchema.safeParse(error("not_found")).success).toBe(true);
    expect(errorResponseSchema.safeParse(error("oops")).success).toBe(false);
  });
});
