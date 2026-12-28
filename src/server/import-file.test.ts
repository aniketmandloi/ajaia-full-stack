import { readFile } from "node:fs/promises";
import { getSchema } from "@tiptap/core";
import { expect, test } from "vitest";
import { editorExtensions } from "@/shared/editor-extensions";
import { importFile } from "./import-file";

async function fixture(extension: string) {
  const name = "format." + extension;
  const data = await readFile("src/server/fixtures/" + name);
  return importFile(new File([data], name, { type: "application/octet-stream" }));
}

test("plain text keeps literal markup and distinguishes breaks from paragraphs", async () => {
  const { content } = await fixture("txt");
  expect(content.content).toEqual([
    { type: "paragraph", content: [
      { type: "text", text: "<b>Literal</b>" },
      { type: "hardBreak" },
      { type: "text", text: "next" },
    ] },
    { type: "paragraph", content: [{ type: "text", text: "last" }] },
  ]);
});

test.each(["md", "docx"])("%s preserves headings, nested lists and marks", async (ext) => {
  const { content } = await fixture(ext);
  const doc = getSchema(editorExtensions).nodeFromJSON(content);
  doc.check();
  expect(doc.child(0).type.name).toBe("heading");
  const list = doc.child(1);
  expect(list.type.name).toBe("bulletList");
  expect(list.child(0).child(1).type.name).toBe("bulletList");
  const marks: Record<string, string[]> = {};
  doc.descendants((node) => {
    if (node.text) marks[node.text] = node.marks.map((mark) => mark.type.name);
  });
  expect(marks).toMatchObject({ Bold: ["bold"], Italic: ["italic"], Underline: ["underline"] });
});

test("Markdown retains table text and drops scripts, unsafe links and images", async () => {
  const md = "| heading |\n|---|\n| value |\n\n<script>evil()</script>\n\n[link](javascript:evil)\n\n![image](sample.png)";
  const { content } = await importFile(new File([md], "table.md"));
  const json = JSON.stringify(content);
  expect(json).toContain("value");
  expect(json).toContain("link");
  expect(json).not.toMatch(/evil|javascript:|sample.png/);
});
