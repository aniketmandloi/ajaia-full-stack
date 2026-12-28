// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  exportDocument,
  getDocument,
  renameDocument,
  saveContent,
} from "@/client/api";
import { getOpening, setOpening } from "@/client/opening-document";
import { getButton, render } from "@/components/test-render";
import type { DocumentDetail } from "@/shared/contract";
import { DocumentPage } from "./document-page";

vi.mock("@/client/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/client/api")>()),
  exportDocument: vi.fn(),
  getDocument: vi.fn(),
  renameDocument: vi.fn(),
  saveContent: vi.fn(),
}));

const document: DocumentDetail = {
  id: "10",
  title: "Roadmap",
  owner: { id: "1", name: "Alice", email: "alice@example.com" },
  access: "owner",
  updatedAt: new Date(0).toISOString(),
  version: 4,
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Hi" }] }],
  },
};

let container: HTMLElement;
const open = async () => {
  container = await render(<DocumentPage id="10" />);
};
const click = (name: string) =>
  act(async () => getButton(container, name).click());

function titleInput() {
  return container.querySelector<HTMLInputElement>(
    'input[aria-label="Document title"]',
  )!;
}

async function typeTitle(value: string, key: "Enter" | "Escape") {
  const input = titleInput();
  await act(async () => {
    input.focus();
    // React ignores a plain assignment, because it tracks the value itself.
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => {
    input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
}

beforeEach(() => {
  vi.mocked(getDocument).mockResolvedValue(document);
  vi.mocked(renameDocument).mockResolvedValue(document);
  vi.mocked(saveContent).mockResolvedValue({ ...document, version: 5 });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe("DocumentPage", () => {
  it("shows the preview while loading, and only until the server answers", async () => {
    const loading = Promise.withResolvers<DocumentDetail>();
    vi.mocked(getDocument).mockReturnValue(loading.promise);
    setOpening("10", document.content);
    await open();
    expect(container.textContent).toBe("Hi");
    expect(container.querySelector("button")).toBeNull();

    await act(async () =>
      loading.reject(new ApiError("not_found", "Not found.")),
    );
    expect(container.textContent).not.toContain("Hi");
    expect(getOpening("10")).toBeUndefined();
  });

  it("saves an edit with the version it was loaded with", async () => {
    await open();
    vi.useFakeTimers();
    await click("Bulleted list");
    expect(container.textContent).toContain("Saving...");
    await act(() => vi.advanceTimersByTimeAsync(1000));

    expect(saveContent).toHaveBeenCalledExactlyOnceWith(
      "10",
      expect.objectContaining({
        content: [expect.objectContaining({ type: "bulletList" })],
      }),
      4,
    );
    expect(container.textContent).toContain("Saved");
  });

  it("saves a pending edit when leaving the page", async () => {
    await open();
    await click("Bulleted list");
    expect(saveContent).not.toHaveBeenCalled();
    await render(null);
    expect(saveContent).toHaveBeenCalledOnce();
  });

  it("keeps the text on a conflict and can load the latest version", async () => {
    vi.mocked(saveContent).mockRejectedValue(
      new ApiError("version_conflict", "Changed."),
    );
    await open();
    vi.useFakeTimers();
    await click("Bulleted list");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(container.textContent).toContain("Someone else changed");
    expect(container.querySelector(".document-content ul")).not.toBeNull();

    vi.mocked(getDocument).mockResolvedValue({
      ...document,
      version: 5,
      content: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Theirs" }] },
        ],
      },
    });
    await click("Load latest");
    expect(container.querySelector(".document-content")?.textContent).toBe(
      "Theirs",
    );
    expect(container.textContent).not.toContain("Someone else changed");
    expect(saveContent).toHaveBeenCalledOnce();
  });

  it("renames on Enter", async () => {
    await open();
    await typeTitle("  Plan ", "Enter");
    expect(renameDocument).toHaveBeenCalledExactlyOnceWith("10", "Plan");
    expect(titleInput().value).toBe("Plan");
  });

  it.each([
    ["Escape", "Plan", "Escape"],
    ["a blank title", "   ", "Enter"],
  ] as const)("goes back to the old title on %s", async (_, value, key) => {
    await open();
    await typeTitle(value, key);
    expect(renameDocument).not.toHaveBeenCalled();
    expect(titleInput().value).toBe("Roadmap");
  });

  it("is read-only for a viewer", async () => {
    vi.mocked(getDocument).mockResolvedValue({ ...document, access: "viewer" });
    await open();
    expect(container.querySelector("h1")?.textContent).toBe("Roadmap");
    expect(container.querySelector("input, select")).toBeNull();
    expect(container.querySelectorAll("button")).toHaveLength(1);
    expect(getButton(container, "Download as Markdown").disabled).toBe(false);
    expect(container.textContent).toContain("Shared by Alice");
    expect(container.textContent).toContain("View only");
  });

  it("lets an editor edit but not share", async () => {
    vi.mocked(getDocument).mockResolvedValue({ ...document, access: "editor" });
    await open();
    expect(getButton(container, "Bold").disabled).toBe(false);
    expect(container.textContent).toContain("Shared by Alice");
    expect(() => getButton(container, "Share")).toThrow();
  });

  it("lets the owner share", async () => {
    await open();
    expect(getButton(container, "Share")).toBeTruthy();
    expect(container.textContent).not.toContain("Shared by");
  });

  it("stops editing when access is lost while the document is open", async () => {
    vi.mocked(getDocument).mockResolvedValue({ ...document, access: "editor" });
    vi.mocked(saveContent).mockRejectedValue(
      new ApiError("forbidden", "You can only view this document."),
    );
    await open();
    vi.useFakeTimers();
    await click("Bulleted list");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(container.textContent).toContain("You can only view this document.");
    expect(container.querySelector(".document-content ul")).not.toBeNull();
    expect(container.querySelector("select")).toBeNull();
  });

  describe("download", () => {
    const downloaded = vi.fn();
    const download = () => click("Download as Markdown");

    beforeEach(() => {
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
        function (this: HTMLAnchorElement) {
          downloaded(this.download);
        },
      );
      vi.mocked(exportDocument).mockResolvedValue(new File([""], "Roadmap.md"));
    });

    it.each(["rename", "save"])("waits when the %s is last", async (last) => {
      const rename = Promise.withResolvers<DocumentDetail>();
      const save = Promise.withResolvers<DocumentDetail>();
      const finishRename = () => rename.resolve(document);
      const finishSave = () => save.resolve({ ...document, version: 5 });
      vi.mocked(renameDocument).mockReturnValue(rename.promise);
      vi.mocked(saveContent).mockReturnValue(save.promise);
      await open();
      await click("Bulleted list");
      await typeTitle("Plan", "Enter");
      await download();
      await act(async () => (last === "rename" ? finishSave : finishRename)());
      expect(exportDocument).not.toHaveBeenCalled();
      await act(async () => (last === "rename" ? finishRename : finishSave)());
      expect(exportDocument).toHaveBeenCalledExactlyOnceWith("10");
      expect(downloaded).toHaveBeenCalledExactlyOnceWith("Roadmap.md");
    });

    it("does not download an old version when saving fails", async () => {
      vi.mocked(saveContent).mockRejectedValue(
        new ApiError("network_error", "Offline."),
      );
      await open();
      await click("Bulleted list");
      await download();
      expect(container.textContent).toContain(
        "Not downloaded, because your latest changes are not saved.",
      );
      expect(exportDocument).not.toHaveBeenCalled();
    });

    it("explains a failed download and can try again", async () => {
      vi.mocked(exportDocument).mockRejectedValueOnce(
        new ApiError("network_error", "Offline."),
      );
      await open();
      await download();
      expect(container.textContent).toContain(
        "Could not download the document. Offline.",
      );
      await download();
      expect(container.textContent).not.toContain("Could not download");
      expect(downloaded).toHaveBeenCalledOnce();
    });
  });

  it("explains a document that is missing or not shared", async () => {
    vi.mocked(getDocument).mockRejectedValue(
      new ApiError("not_found", "Not found."),
    );
    await open();
    expect(container.textContent).toContain(
      "This document does not exist or you do not have access.",
    );
  });
});
