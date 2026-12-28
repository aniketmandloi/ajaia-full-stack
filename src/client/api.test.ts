// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exportDocument, getSession, getUsers, importDocument } from "./api";

const fetchMock = vi.fn<typeof fetch>();
const assign = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(window.location, "assign").mockImplementation(assign);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const alice = {
  id: "00000000-0000-0000-0000-000000000001",
  name: "Alice",
  email: "alice@example.com",
};

describe("api", () => {
  it("returns the parsed response", async () => {
    fetchMock.mockResolvedValue(Response.json({ users: [alice] }));
    await expect(getUsers()).resolves.toEqual([alice]);
    expect(assign).not.toHaveBeenCalled();
  });

  it("uploads an import as a multipart form", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));
    const file = new File(["text"], "notes.md");
    await expect(importDocument(file)).rejects.toThrow();

    const [path, init] = fetchMock.mock.lastCall!;
    expect(path).toBe("/api/documents/import");
    expect((init!.body as FormData).get("file")).toMatchObject({
      name: "notes.md",
    });
    // The browser has to set it, because it includes the part boundary.
    expect(init!.headers).toBeUndefined();
  });

  it("names an exported file as the server says", async () => {
    const name = "Plan (50%) 計画.md";
    fetchMock.mockResolvedValue(
      new Response("# Plan", {
        headers: {
          "Content-Disposition": `attachment; filename="document.md"; filename*=UTF-8''${encodeURIComponent(name)}`,
        },
      }),
    );
    const file = await exportDocument("10");
    expect(fetchMock.mock.lastCall![0]).toBe("/api/documents/10/export");
    expect(file.name).toBe(name);
    await expect(file.text()).resolves.toBe("# Plan");
  });

  it("throws the server's code and message", async () => {
    const error = { code: "forbidden", message: "You can only view this." };
    fetchMock.mockResolvedValue(Response.json({ error }, { status: 403 }));
    await expect(getUsers()).rejects.toMatchObject(error);
  });

  it("goes to the login page when the session is missing", async () => {
    const error = { code: "unauthorized", message: "Sign in first." };
    fetchMock.mockResolvedValue(Response.json({ error }, { status: 401 }));
    await expect(getSession()).rejects.toMatchObject(error);
    expect(assign).toHaveBeenCalledWith("/login");
  });

  it("handles a failure that is not JSON", async () => {
    fetchMock.mockResolvedValue(new Response("Bad gateway", { status: 502 }));
    await expect(getUsers()).rejects.toMatchObject({ code: "internal_error" });
  });

  it("handles an unreachable server", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(getUsers()).rejects.toMatchObject({ code: "network_error" });
  });
});
