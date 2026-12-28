// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, createDocument, listDocuments } from "@/client/api";
import { getButton, render } from "@/components/test-render";
import type { DocumentDetail, DocumentSummary } from "@/shared/contract";
import { DocumentLists } from "./document-lists";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/client/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/client/api")>()),
  listDocuments: vi.fn(),
  createDocument: vi.fn(),
}));

const alice = { id: "1", name: "Alice", email: "alice@example.com" };
const summary: DocumentSummary = {
  id: "10",
  title: "Roadmap",
  owner: alice,
  access: "owner",
  updatedAt: new Date().toISOString(),
};

function section(container: HTMLElement, title: string) {
  const element = container.querySelector(`section[aria-label="${title}"]`);
  if (!element) throw new Error(`No "${title}" section`);
  return element.textContent;
}

beforeEach(() => {
  vi.mocked(listDocuments).mockResolvedValue({ owned: [], shared: [] });
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("DocumentLists", () => {
  it("separates owned documents from shared ones", async () => {
    vi.mocked(listDocuments).mockResolvedValue({
      owned: [summary],
      shared: [
        { ...summary, id: "11", title: "Budget", access: "viewer" },
        { ...summary, id: "12", title: "Notes", access: "editor" },
      ],
    });
    const container = await render(<DocumentLists />);

    expect(section(container, "My documents")).toContain("Roadmap");
    expect(section(container, "My documents")).not.toContain("Owned by");
    expect(section(container, "Shared with me")).toMatch(
      /Budget.*Owned by Alice.*Can view.*Notes.*Can edit/,
    );
  });

  it("explains empty lists", async () => {
    const container = await render(<DocumentLists />);
    expect(section(container, "My documents")).toContain("No documents yet");
    expect(section(container, "Shared with me")).toContain("Nothing here yet");
  });

  it("can retry after a failure", async () => {
    vi.mocked(listDocuments).mockRejectedValueOnce(
      new ApiError("internal_error", "The server failed."),
    );
    const container = await render(<DocumentLists />);
    expect(section(container, "My documents")).toContain("The server failed.");

    await act(async () => getButton(container, "Try again").click());
    expect(section(container, "My documents")).toContain("No documents yet");
  });

  it("creates one document on a double click and opens it", async () => {
    vi.mocked(createDocument).mockResolvedValue({ id: "20" } as DocumentDetail);
    const container = await render(<DocumentLists />);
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
    const container = await render(<DocumentLists />);
    await act(async () => getButton(container, "New document").click());

    expect(container.textContent).toContain("Could not reach the server.");
    expect(getButton(container, "New document").disabled).toBe(false);
  });
});
