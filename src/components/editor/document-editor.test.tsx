// @vitest-environment happy-dom
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getButton, render } from "@/components/test-render";
import type { TiptapDoc } from "@/shared/contract";
import { DocumentEditor } from "./document-editor";

const content: TiptapDoc = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }],
};

const onChange = vi.fn<(content: TiptapDoc) => void>();
let container: HTMLElement;

beforeEach(() => {
  onChange.mockClear();
});

async function renderEditor(editable = true, initial = content) {
  container = await render(
    <DocumentEditor documentId="10" content={initial} editable={editable} onChange={onChange} />,
  );
}

const button = (label: string) => getButton(container, label);
const click = (label: string) => act(() => button(label).click());

describe("DocumentEditor", () => {
  it.each([
    ["Bulleted list", "bulletList"],
    ["Numbered list", "orderedList"],
  ])("%s wraps the paragraph and reports the change", async (label, type) => {
    await renderEditor();
    click(label);

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      type: "doc",
      content: [
        { type, content: [{ type: "listItem", content: content.content }] },
      ],
    });
    expect(button(label).getAttribute("aria-pressed")).toBe("true");
  });

  it("changes the text style", async () => {
    await renderEditor();
    const select = container.querySelector("select")!;
    act(() => {
      select.value = "2";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(onChange.mock.lastCall?.[0].content?.[0]).toMatchObject({
      type: "heading",
      attrs: { level: 2 },
    });
  });

  it.each(["Bold", "Italic", "Underline"])(
    "%s shows as active once toggled",
    async (label) => {
      await renderEditor();
      expect(button(label).getAttribute("aria-pressed")).toBe("false");
      click(label);
      expect(button(label).getAttribute("aria-pressed")).toBe("true");
    },
  );

  it("enables undo and redo only when there is something to do", async () => {
    await renderEditor();
    expect(button("Undo").disabled).toBe(true);
    click("Bulleted list");
    expect(button("Undo").disabled).toBe(false);
    expect(button("Redo").disabled).toBe(true);

    click("Undo");
    expect(onChange.mock.lastCall?.[0]).toEqual(content);
    expect(button("Redo").disabled).toBe(false);
  });

  it("hides the toolbar and blocks editing when read-only", async () => {
    await renderEditor(false);
    expect(container.querySelector("button, select")).toBeNull();
    const text = container.querySelector(".document-content");
    expect(text?.textContent).toBe("Hello");
    expect(text?.getAttribute("contenteditable")).toBe("false");
  });

  it("does not report a change when a document ending in a list is focused", async () => {
    await renderEditor(true, {
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [{ type: "listItem", content: content.content }],
        },
      ],
    });
    click("Bold");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not report a change when it becomes read-only", async () => {
    await renderEditor();
    await renderEditor(false);
    expect(container.querySelector("button, select")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
