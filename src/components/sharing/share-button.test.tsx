// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  getShares,
  getUsers,
  putShare,
  removeShare,
} from "@/client/api";
import { getButton, render } from "@/components/test-render";
import type { Role } from "@/shared/contract";
import { ShareButton } from "./share-button";

vi.mock("@/client/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/client/api")>()),
  getUsers: vi.fn(),
  getShares: vi.fn(),
  putShare: vi.fn(),
  removeShare: vi.fn(),
}));

const [alice, bob, carol] = ["Alice", "Bob", "Carol"].map((name) => ({
  id: name.toLowerCase(),
  name,
  email: `${name.toLowerCase()}@example.com`,
}));

let container: HTMLElement;

async function openDialog() {
  container = await render(<ShareButton documentId="10" owner={alice} />);
  await act(async () => getButton(container, "Share").click());
}

function select(label: string) {
  return container.querySelector<HTMLSelectElement>(
    `select[aria-label="${label}"]`,
  );
}

async function choose(label: string, value: string) {
  const element = select(label)!;
  await act(async () => {
    element.value = value;
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

const submit = () =>
  act(async () =>
    container
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );

const click = (name: string) =>
  act(async () => getButton(container, name).click());

beforeEach(() => {
  vi.mocked(getUsers).mockResolvedValue([alice, bob, carol]);
  vi.mocked(getShares).mockResolvedValue([{ user: bob, role: "viewer" }]);
  vi.mocked(putShare).mockImplementation(async (_, userId, { role }) => ({
    user: userId === "bob" ? bob : carol,
    role,
  }));
  vi.mocked(removeShare).mockResolvedValue();
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("ShareButton", () => {
  it("offers only people without access, and lists the rest", async () => {
    await openDialog();
    const options = [...select("Person")!.options].map((option) => option.value);
    expect(options).toEqual(["carol"]);
    expect(container.querySelector("ul")?.textContent).toMatch(
      /Alice.*Owner.*Bob/,
    );
    expect(select("Access for Bob")?.value).toBe("viewer");
    expect(select("Access for Alice")).toBeNull();
  });

  it("shares with the chosen role, then says everyone has access", async () => {
    await openDialog();
    await choose("Access", "editor");
    await submit();

    expect(putShare).toHaveBeenCalledExactlyOnceWith("10", "carol", {
      role: "editor",
    });
    expect(select("Access for Carol")?.value).toBe("editor");
    expect(container.textContent).toContain("Everyone already has access.");
  });

  it("removes access and offers the person again", async () => {
    await openDialog();
    await click("Remove Bob");
    expect(removeShare).toHaveBeenCalledExactlyOnceWith("10", "bob");
    expect(select("Access for Bob")).toBeNull();
    expect(select("Person")?.options).toHaveLength(2);
  });

  it("shows a role change at once and undoes it when saving fails", async () => {
    let fail!: (error: Error) => void;
    vi.mocked(putShare).mockReturnValue(
      new Promise((_, reject) => {
        fail = reject;
      }),
    );
    await openDialog();
    await choose("Access for Bob", "editor");
    expect(select("Access for Bob")?.value).toBe("editor");

    await act(async () => fail(new ApiError("internal_error", "It broke.")));
    expect(select("Access for Bob")?.value).toBe("viewer");
    expect(container.textContent).toContain(
      "Could not change access for Bob. It broke.",
    );
  });

  it("brings a person back when removing them fails", async () => {
    vi.mocked(removeShare).mockRejectedValue(
      new ApiError("network_error", "Offline."),
    );
    await openDialog();
    await click("Remove Bob");
    expect(select("Access for Bob")?.value).toBe("viewer");
  });

  it("sends quick role changes one after another", async () => {
    const finish: (() => void)[] = [];
    vi.mocked(putShare).mockImplementation(
      (_, __, { role }: { role: Role }) =>
        new Promise((resolve) => {
          finish.push(() => resolve({ user: bob, role }));
        }),
    );
    await openDialog();
    await choose("Access for Bob", "editor");
    await choose("Access for Bob", "viewer");
    expect(putShare).toHaveBeenCalledOnce();

    await act(async () => finish[0]());
    expect(putShare).toHaveBeenLastCalledWith("10", "bob", { role: "viewer" });
  });

  it("shows the saved role when only the earlier of two changes failed", async () => {
    let fail!: (error: Error) => void;
    vi.mocked(removeShare).mockReturnValue(
      new Promise((_, reject) => {
        fail = reject;
      }),
    );
    await openDialog();
    await click("Remove Bob");
    await choose("Person", "bob");
    await choose("Access", "editor");
    await submit();
    await act(async () => fail(new ApiError("internal_error", "It broke.")));

    expect(putShare).toHaveBeenCalledOnce();
    expect(select("Access for Bob")?.value).toBe("editor");
  });

  it("loads current data each time it opens", async () => {
    await openDialog();
    expect(select("Access for Bob")!.value).toBe("viewer");
    await click("Done");
    vi.mocked(getShares).mockResolvedValue([{ user: bob, role: "editor" }]);
    await click("Share");
    expect(select("Access for Bob")!.value).toBe("editor");
  });
});
