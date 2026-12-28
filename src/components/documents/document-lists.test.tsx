// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, getDocument, listDocuments } from "@/client/api";
import { clearOpening, getOpening } from "@/client/opening-document";
import { getButton, render } from "@/components/test-render";
import type { DocumentSummary, TiptapDoc } from "@/shared/contract";
import { DocumentLists } from "./document-lists";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/client/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/client/api")>()),
  getDocument: vi.fn(),
  listDocuments: vi.fn(),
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

  it("shows what is on a sheet once it is in view, and hands it to the page", async () => {
    let scrollIntoView = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(
          readonly notify: (entries: { isIntersecting: boolean }[]) => void,
        ) {}
        observe(target: Element) {
          // Links observe themselves too, to load their page early.
          if (!target.matches(".document-content")) return;
          scrollIntoView = () => this.notify([{ isIntersecting: true }]);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    const content: TiptapDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "First goal" }] },
      ],
    };
    vi.mocked(listDocuments).mockResolvedValue({ owned: [summary], shared: [] });
    vi.mocked(getDocument).mockResolvedValue({ ...summary, version: 1, content });
    const container = await render(<DocumentLists />);
    expect(getDocument).not.toHaveBeenCalled();

    await act(async () => scrollIntoView());
    await vi.waitFor(() =>
      expect(section(container, "My documents")).toContain("First goal"),
    );
    const link = container.querySelector("li a")!;
    link.addEventListener("click", (event) => event.preventDefault());
    await act(async () => (link as HTMLElement).click());
    expect(getOpening("10")).toEqual(content);
    clearOpening();
    vi.unstubAllGlobals();
  });
});
