import type { ReactNode } from "react";

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm border border-rule px-1.5 text-sm text-fg">
      {children}
    </span>
  );
}
