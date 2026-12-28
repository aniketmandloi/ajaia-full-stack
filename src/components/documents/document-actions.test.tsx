// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, createDocument, importDocument } from "@/client/api";
import { getButton, render } from "@/components/test-render";
import { MAX_IMPORT_BYTES, type DocumentDetail } from "@/shared/contract";
import { DocumentActions } from "./document-actions";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/client/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/client/api")>()),
  createDocument: vi.fn(),
  importDocument: vi.fn(),
}));

let container: HTMLElement;

beforeEach(async () => {
  container = await render(<DocumentActions />);
});

afterEach(() => {
  vi.resetAllMocks();
});

const alert = () => container.querySelector('[role="alert"]')?.textContent;

async function choose(file: File) {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

describe("New document", () => {
  it("creates one document on a double click and opens it", async () => {
    vi.mocked(createDocument).mockResolvedValue({ id: "20" } as DocumentDetail);
    const button = getButton(container, "New document");
    await act(async () => {
      button.click();
      button.click();
    });
    expect(createDocument).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledExactlyOnceWith("/documents/20");
  });

  it("allows another try when creating fails", async () => {
    vi.mocked(createDocument).mockRejectedValueOnce(
      new ApiError("network_error", "Could not reach the server."),
    );
    await act(async () => getButton(container, "New document").click());
    expect(alert()).toBe("Could not reach the server.");
    expect(getButton(container, "New document").disabled).toBe(false);
  });
});

describe("Import file", () => {
  it("states the limits before a file is chosen", () => {
    expect(container.textContent).toContain(
      "Import .txt, .md, or .docx files up to 2 MB.",
    );
  });

  it.each(["notes.txt", "notes.md", "Notes.DOCX"])(
    "uploads %s and opens the new document",
    async (name) => {
      vi.mocked(importDocument).mockResolvedValue({
        id: "30",
      } as DocumentDetail);
      const file = new File(["text"], name);
      await choose(file);
      expect(importDocument).toHaveBeenCalledExactlyOnceWith(file);
      expect(push).toHaveBeenCalledExactlyOnceWith("/documents/30");
    },
  );

  it("blocks both buttons while uploading", async () => {
    vi.mocked(importDocument).mockReturnValue(new Promise(() => {}));
    await choose(new File(["text"], "notes.md"));
    expect(getButton(container, "Importing file").disabled).toBe(true);
    expect(getButton(container, "New document").disabled).toBe(true);
  });

  it.each([
    ["another type", new File(["x"], "report.pdf"), /"report.pdf" cannot be/],
    [
      "a file over the limit",
      new File([new Uint8Array(MAX_IMPORT_BYTES + 1)], "big.txt"),
      /"big.txt" is too large/,
    ],
  ])("refuses %s without uploading", async (_, file, message) => {
    await choose(file);
    expect(alert()).toMatch(message);
    expect(importDocument).not.toHaveBeenCalled();
  });

  it("shows why the server refused a file and allows another try", async () => {
    vi.mocked(importDocument)
      .mockRejectedValueOnce(
        new ApiError("validation_failed", "This file is not a Word document."),
      )
      .mockResolvedValueOnce({ id: "30" } as DocumentDetail);
    const file = new File(["not a zip"], "broken.docx");
    await choose(file);
    expect(alert()).toBe("This file is not a Word document.");
    expect(getButton(container, "Import file").disabled).toBe(false);

    await choose(file);
    expect(alert()).toBeUndefined();
    expect(push).toHaveBeenCalledOnce();
  });
});
