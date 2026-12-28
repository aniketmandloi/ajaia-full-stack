import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TiptapDoc } from "@/shared/contract";
import { ApiError } from "./api";
import { Autosave } from "./autosave";

const doc = (text: string): TiptapDoc => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

/** A save that stays open until the test settles it. */
function controlledSave() {
  const calls: {
    content: TiptapDoc;
    version: number;
    resolve: () => Promise<void>;
    reject: (error: unknown) => Promise<void>;
  }[] = [];
  const save = (content: TiptapDoc, version: number) => {
    const { promise, resolve, reject } =
      Promise.withResolvers<{ version: number }>();
    const settled = () => vi.advanceTimersByTimeAsync(0).then(() => {});
    calls.push({
      content,
      version,
      resolve: () => (resolve({ version: version + 1 }), settled()),
      reject: (error) => (reject(error), settled()),
    });
    return promise;
  };
  return { calls, save };
}

const pause = () => vi.advanceTimersByTimeAsync(1000);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Autosave", () => {
  it("saves once after rapid typing, with the last content", async () => {
    const { calls, save } = controlledSave();
    const autosave = new Autosave(1, save);
    for (const text of ["a", "ab", "abc"]) {
      autosave.change(doc(text));
      await vi.advanceTimersByTimeAsync(300);
    }
    expect(calls).toHaveLength(0);
    expect(autosave.hasUnsavedChanges()).toBe(true);

    await pause();
    expect(calls).toMatchObject([{ content: doc("abc"), version: 1 }]);

    await calls[0].resolve();
    expect(autosave.getStatus()).toEqual({ state: "saved" });
    expect(autosave.hasUnsavedChanges()).toBe(false);
  });

  it("sends edits made during a save afterwards, with the new version", async () => {
    const { calls, save } = controlledSave();
    const autosave = new Autosave(1, save);
    autosave.change(doc("first"));
    await pause();
    autosave.change(doc("second"));
    await pause();
    expect(calls).toHaveLength(1);

    await calls[0].resolve();
    expect(autosave.getStatus()).toEqual({ state: "saving" });
    await pause();
    expect(calls[1]).toMatchObject({ content: doc("second"), version: 2 });

    await calls[1].resolve();
    expect(autosave.getStatus()).toEqual({ state: "saved" });
  });

  it("flush saves at once, and right after a save that is running", async () => {
    const { calls, save } = controlledSave();
    const autosave = new Autosave(1, save);
    autosave.change(doc("first"));
    autosave.flush();
    expect(calls).toHaveLength(1);

    autosave.change(doc("second"));
    autosave.flush();
    expect(calls).toHaveLength(1);
    await calls[0].resolve();
    expect(calls[1]).toMatchObject({ content: doc("second"), version: 2 });
  });

  it("flush does nothing when everything is saved", () => {
    const { calls, save } = controlledSave();
    new Autosave(1, save).flush();
    expect(calls).toHaveLength(0);
  });

  it("keeps the content of a failed save for a retry", async () => {
    const { calls, save } = controlledSave();
    const autosave = new Autosave(1, save);
    autosave.change(doc("text"));
    await pause();
    await calls[0].reject(new ApiError("network_error", "Offline."));
    expect(autosave.getStatus()).toEqual({
      state: "failed",
      message: "Offline.",
    });
    expect(autosave.hasUnsavedChanges()).toBe(true);

    autosave.flush();
    expect(calls[1]).toMatchObject({ content: doc("text"), version: 1 });
  });

  it("retries a failed save with edits made in the meantime", async () => {
    const { calls, save } = controlledSave();
    const autosave = new Autosave(1, save);
    autosave.change(doc("old"));
    await pause();
    autosave.change(doc("new"));
    await calls[0].reject(new Error("boom"));
    autosave.flush();
    expect(calls[1]).toMatchObject({ content: doc("new"), version: 1 });
  });

  it.each([
    ["version_conflict", "conflict"],
    ["forbidden", "stopped"],
    ["not_found", "stopped"],
  ] as const)("stops saving after %s", async (code, state) => {
    const { calls, save } = controlledSave();
    const autosave = new Autosave(1, save);
    autosave.change(doc("mine"));
    await pause();
    await calls[0].reject(new ApiError(code, "No."));
    expect(autosave.getStatus()).toMatchObject({ state });

    autosave.change(doc("mine too"));
    await pause();
    autosave.flush();
    expect(calls).toHaveLength(1);
    expect(autosave.getStatus()).toMatchObject({ state });
    expect(autosave.hasUnsavedChanges()).toBe(true);
  });

  it("finishes only when edits made during a save are saved too", async () => {
    const { calls, save } = controlledSave();
    const autosave = new Autosave(1, save);
    autosave.change(doc("a"));
    const finished = vi.fn();
    void autosave.finish().then(finished);
    expect(calls).toHaveLength(1);

    autosave.change(doc("ab"));
    await calls[0].resolve();
    expect(finished).not.toHaveBeenCalled();
    await pause();
    await calls[1].resolve();
    expect(calls[1].content).toEqual(doc("ab"));
    expect(finished).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("reports edits that could not be saved when finishing", async () => {
    const { calls, save } = controlledSave();
    const autosave = new Autosave(1, save);
    await expect(autosave.finish()).resolves.toBe(true);

    autosave.change(doc("a"));
    const finished = autosave.finish();
    await calls[0].reject(new ApiError("network_error", "Offline."));
    await expect(finished).resolves.toBe(false);
  });
});
