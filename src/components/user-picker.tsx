"use client";

import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { errorMessage, getUsers, signIn } from "@/client/api";
import { useResource } from "@/client/use-resource";
import { PersonMark } from "./ui/person-mark";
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
      <ul className="mt-12 grid gap-4 sm:grid-cols-3 sm:gap-8">
        {resource.data.map((user, index) => (
          <li
            key={user.id}
            style={{ "--order": index } as CSSProperties}
            className="group animate-lay-down sm:odd:-rotate-2 sm:even:rotate-1"
          >
            <button
              type="button"
              disabled={pendingId !== undefined}
              onClick={() => choose(user.id)}
              className="paper flex w-full items-center gap-4 p-5 text-left shadow-sheet transition duration-300 ease-out not-disabled:hover:shadow-lifted disabled:opacity-70 sm:aspect-4/5 sm:flex-col sm:items-start sm:justify-between sm:p-7 sm:not-disabled:hover:-translate-y-2 sm:group-odd:not-disabled:hover:rotate-2 sm:group-even:not-disabled:hover:-rotate-1"
            >
              <PersonMark
                user={user}
                className="size-12 text-xl sm:size-16 sm:text-3xl"
              />
              <span className="min-w-0">
                <span className="block font-document text-2xl font-semibold">
                  {pendingId === user.id
                    ? `Signing in as ${user.name}`
                    : user.name}
                </span>
                <span className="block truncate text-sm text-muted">
                  {user.email}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-6 text-alert">
          {error}
        </p>
      )}
    </>
  );
}
