import { getSchema, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { editorExtensions } from "@/shared/editor-extensions";

const schema = getSchema(editorExtensions);

function roundTrip(doc: JSONContent) {
  const node = schema.nodeFromJSON(doc);
  node.check();
  return node.toJSON();
}

const paragraph = (text: string, mark?: string): JSONContent => ({
  type: "paragraph",
  content: [
    { type: "text", text, ...(mark && { marks: [{ type: mark }] }) },
  ],
});

describe("editorExtensions", () => {
  it.each(["bold", "italic", "underline"])("keeps %s text", (mark) => {
    const doc = { type: "doc", content: [paragraph("styled", mark)] };
    expect(roundTrip(doc)).toEqual(doc);
  });

  it.each([1, 2, 3])("keeps level %i headings", (level) => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level },
          content: [{ type: "text", text: "Title" }],
        },
      ],
    };
    expect(roundTrip(doc)).toEqual(doc);
  });

  it.each(["bulletList", "orderedList"])("keeps nested %s items", (type) => {
    const list = (items: JSONContent[]): JSONContent => ({
      type,
      content: [{ type: "listItem", content: items }],
    });
    const doc = {
      type: "doc",
      content: [list([paragraph("outer"), list([paragraph("inner")])])],
    };
    expect(roundTrip(doc)).toMatchObject(doc);
  });

  it("rejects an unknown node type", () => {
    const doc = { type: "doc", content: [{ type: "iframe" }] };
    expect(() => roundTrip(doc)).toThrow(/Unknown node type/);
  });

  it("rejects text placed directly in the document", () => {
    const doc = { type: "doc", content: [{ type: "text", text: "loose" }] };
    expect(() => roundTrip(doc)).toThrow(/Invalid content/);
  });
});
