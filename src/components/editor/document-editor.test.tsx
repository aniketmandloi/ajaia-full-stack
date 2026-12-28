// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TiptapDoc } from "@/shared/contract";
import { DocumentEditor } from "./document-editor";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const content: TiptapDoc = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }],
};

let container: HTMLElement;
let root: Root;
const onChange = vi.fn<(content: TiptapDoc) => void>();

beforeEach(() => {
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  onChange.mockClear();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function render(editable = true, initial = content) {
  act(() =>
    root.render(
      <DocumentEditor
        content={initial}
        editable={editable}
        onChange={onChange}
      />,
    ),
  );
}

function button(label: string) {
  const element = container.querySelector<HTMLButtonElement>(
    `button[aria-label="${label}"]`,
  );
  if (!element) throw new Error(`No "${label}" button`);
  return element;
}

const click = (label: string) => act(() => button(label).click());

describe("DocumentEditor", () => {
  it.each([
    ["Bulleted list", "bulletList"],
    ["Numbered list", "orderedList"],
  ])("%s wraps the paragraph and reports the change", (label, type) => {
    render();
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

  it("changes the text style", () => {
    render();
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
    (label) => {
      render();
      expect(button(label).getAttribute("aria-pressed")).toBe("false");
      click(label);
      expect(button(label).getAttribute("aria-pressed")).toBe("true");
    },
  );

  it("enables undo and redo only when there is something to do", () => {
    render();
    expect(button("Undo").disabled).toBe(true);
    click("Bulleted list");
    expect(button("Undo").disabled).toBe(false);
    expect(button("Redo").disabled).toBe(true);

    click("Undo");
    expect(onChange.mock.lastCall?.[0]).toEqual(content);
    expect(button("Redo").disabled).toBe(false);
  });

  it("hides the toolbar and blocks editing when read-only", () => {
    render(false);
    expect(container.querySelector("button, select")).toBeNull();
    const text = container.querySelector(".document-content");
    expect(text?.textContent).toBe("Hello");
    expect(text?.getAttribute("contenteditable")).toBe("false");
  });

  it("does not report a change when a document ending in a list is focused", () => {
    render(true, {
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

  it("does not report a change when it becomes read-only", () => {
    render();
    render(false);
    expect(container.querySelector("button, select")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
