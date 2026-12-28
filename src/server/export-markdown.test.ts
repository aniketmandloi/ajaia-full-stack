import { getSchema } from "@tiptap/core";
import { generateJSON } from "@tiptap/html/server";
import { expect, test } from "vitest";
import type { TiptapDoc } from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";
import { toMarkdown } from "./export-markdown";
import { importFile } from "./import-file";

const schema = getSchema(editorExtensions);

async function exportAndImport(content: TiptapDoc) {
  const file = new File([toMarkdown(content)], "export.md");
  return schema.nodeFromJSON((await importFile(file)).content).toJSON();
}

test.each([
  ["headings", "<h1>One</h1><h2>Two</h2><h3>Three</h3><p>Text</p>"],
  ["marks", "<p><strong>b</strong> <em>i</em> <u>u</u> <strong><em><u>all</u></em></strong></p>"],
  ["nested bullets", "<ul><li><p>a</p><ul><li><p>b</p></li></ul></li><li><p>c</p></li></ul>"],
  ["nested numbers", "<ol><li><p>a</p><ol><li><p>b</p></li></ol></li><li><p>c</p></li></ol>"],
  ["mixed lists", "<ol><li><p>a</p><ul><li><p><u>b</u></p></li></ul></li></ol>"],
  ["line breaks", "<p>a<br>b</p>"],
])("exporting and importing again keeps %s", async (_, html) => {
  const content = generateJSON(html, editorExtensions) as TiptapDoc;
  expect(await exportAndImport(content)).toEqual(schema.nodeFromJSON(content).toJSON());
});

test.each([
  "# a", "- a", "+ a", "* a", "1. a", "2) a", "---", "===", "> a", "`a`", "a_b_c *d*", "<b>a</b>",
])("the literal text %s is not read as formatting", async (text) => {
  const content: TiptapDoc = {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text }] },
      { type: "paragraph", content: [
        { type: "text", text: "Line" }, { type: "hardBreak" }, { type: "text", text },
      ] },
    ],
  };
  expect(await exportAndImport(content)).toEqual(schema.nodeFromJSON(content).toJSON());
});

test("indented text does not become a code block", async () => {
  const content: TiptapDoc = {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "    a" }] }],
  };
  expect((await exportAndImport(content)).content).toEqual([
    { type: "paragraph", content: [{ type: "text", text: "a" }] },
  ]);
});
