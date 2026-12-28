import { ViewTransition, type ReactNode } from "react";

/** Fades a route's content out and in while the mat behind it stays put. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
