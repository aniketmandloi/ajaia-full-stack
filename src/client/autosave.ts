import type { TiptapDoc } from "@/shared/contract";
import { ApiError, errorMessage } from "./api";

const SAVE_DELAY_MS = 1000;

export type SaveStatus =
  | { state: "saved" }
  | { state: "saving" }
  /** The next edit or a retry tries again. */
  | { state: "failed"; message: string }
  /** Someone else saved first. No more saves until the document is reloaded. */
  | { state: "conflict" }
  /** The user lost access. No more saves. */
  | { state: "stopped"; message: string };

type Save = (
  content: TiptapDoc,
  version: number,
) => Promise<{ version: number }>;

/**
 * Saves content once typing pauses. At most one save runs at a time, because
 * each one needs the version number that the previous one returned.
 */
export class Autosave {
  private status: SaveStatus = { state: "saved" };
  private unsaved?: TiptapDoc;
  private timer?: ReturnType<typeof setTimeout>;
  private running = false;
  private flushAfterRun = false;
  private listeners = new Set<() => void>();

  constructor(
    private version: number,
    private readonly save: Save,
  ) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getStatus = () => this.status;

  hasUnsavedChanges() {
    return this.running || this.unsaved !== undefined;
  }

  change(content: TiptapDoc) {
    this.unsaved = content;
    if (this.isHalted()) return;
    this.setStatus({ state: "saving" });
    if (!this.running) this.schedule();
  }

  /** Saves now instead of waiting for a pause. Also used to retry. */
  flush() {
    if (this.running) this.flushAfterRun = true;
    else void this.run();
  }

  /** Saves now and waits for it. Returns whether everything is saved. */
  async finish() {
    this.flush();
    while (this.status.state === "saving") {
      await new Promise<void>((resolve) => {
        const stop = this.subscribe(() => {
          stop();
          resolve();
        });
      });
    }
    return !this.hasUnsavedChanges();
  }

  private isHalted() {
    return this.status.state === "conflict" || this.status.state === "stopped";
  }

  private schedule() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(), SAVE_DELAY_MS);
  }

  private async run() {
    clearTimeout(this.timer);
    const content = this.unsaved;
    if (!content || this.isHalted()) return;

    this.unsaved = undefined;
    this.running = true;
    this.setStatus({ state: "saving" });
    try {
      this.version = (await this.save(content, this.version)).version;
      this.running = false;
    } catch (error) {
      this.running = false;
      this.flushAfterRun = false;
      this.unsaved ??= content;
      this.setStatus(failureStatus(error));
      return;
    }

    const flush = this.flushAfterRun;
    this.flushAfterRun = false;
    if (!this.unsaved) this.setStatus({ state: "saved" });
    else if (flush) await this.run();
    else this.schedule();
  }

  private setStatus(status: SaveStatus) {
    this.status = status;
    this.listeners.forEach((listener) => listener());
  }
}

function failureStatus(error: unknown): SaveStatus {
  const code = error instanceof ApiError ? error.code : undefined;
  if (code === "version_conflict") return { state: "conflict" };
  if (code === "forbidden" || code === "not_found") {
    return { state: "stopped", message: errorMessage(error) };
  }
  return { state: "failed", message: errorMessage(error) };
}
