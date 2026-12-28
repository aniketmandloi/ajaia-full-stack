import type { ReactNode } from "react";

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm bg-accent-soft px-2 py-0.5 text-sm text-accent">
      {children}
    </span>
  );
}
