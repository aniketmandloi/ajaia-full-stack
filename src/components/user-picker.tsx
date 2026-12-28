"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { errorMessage, getUsers, signIn } from "@/client/api";
import { useResource } from "@/client/use-resource";
import { LoadError, Loading } from "./ui/status";

export function UserPicker() {
  const router = useRouter();
  const { resource, retry } = useResource(getUsers);
  const [pendingId, setPendingId] = useState<string>();
  const [error, setError] = useState<string>();

  async function choose(userId: string) {
    setPendingId(userId);
    setError(undefined);
    try {
      await signIn({ userId });
      router.push("/");
    } catch (error) {
      setError(errorMessage(error));
      setPendingId(undefined);
    }
  }

  if (resource.status === "loading") return <Loading label="Loading users." />;
  if (resource.status === "error") {
    return <LoadError message={resource.message} onRetry={retry} />;
  }

  return (
    <>
      <ul className="mt-8 divide-y divide-rule border-y border-rule">
        {resource.data.map((user) => (
          <li key={user.id}>
            <button
              type="button"
              disabled={pendingId !== undefined}
              onClick={() => choose(user.id)}
              className="flex w-full flex-wrap items-baseline justify-between gap-x-4 px-2 py-4 text-left hover:bg-accent-soft disabled:opacity-60"
            >
              <span className="font-medium">
                {pendingId === user.id ? `Signing in as ${user.name}` : user.name}
              </span>
              <span className="text-sm text-muted">{user.email}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-4 text-alert">
          {error}
        </p>
      )}
    </>
  );
}
