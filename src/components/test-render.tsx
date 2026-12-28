import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, vi } from "vitest";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

let mounted: { container: HTMLElement; root: Root } | undefined;

afterEach(() => {
  act(() => mounted?.root.unmount());
  mounted?.container.remove();
  mounted = undefined;
});

/** Renders into the page. Calling it again in one test updates the same tree. */
export async function render(element: ReactNode) {
  if (!mounted) {
    const container = document.body.appendChild(document.createElement("div"));
    mounted = { container, root: createRoot(container) };
  }
  const { container, root } = mounted;
  await act(async () => root.render(element));
  return container;
}

export function getButton(container: HTMLElement, name: string) {
  const button = [...container.querySelectorAll("button")].find(
    (candidate) =>
      (candidate.getAttribute("aria-label") ?? candidate.textContent) === name,
  );
  if (!button) throw new Error(`No "${name}" button`);
  return button;
}
