"use client";

import { useEffect, useState } from "react";
import { Button } from "./button";

const SLOW_AFTER_MS = 3000;

export function Loading({ label }: { label: string }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <p role="status" className="animate-appear py-6 [animation-delay:400ms] text-muted">
      {label}
      {slow && " The first request after a quiet period takes a few seconds."}
    </p>
  );
}

export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4 py-6">
      <p className="text-alert">{message}</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
