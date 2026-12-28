"use client";

import { useCallback, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import {
  errorMessage,
  getShares,
  getUsers,
  putShare,
  removeShare,
} from "@/client/api";
import { useResource } from "@/client/use-resource";
import { Button } from "@/components/ui/button";
import { PersonMark } from "@/components/ui/person-mark";
import { LoadError, Loading } from "@/components/ui/status";
import type { Role, Share, User } from "@/shared/contract";
import { RoleSelect } from "./role-select";

type SharePanelProps = { documentId: string; owner: User };

export function SharePanel({ documentId, owner }: SharePanelProps) {
  const load = useCallback(async () => {
    const [users, shares] = await Promise.all([
      getUsers(),
      getShares(documentId),
    ]);
    return { users, shares };
  }, [documentId]);
  const { resource, retry } = useResource(load);

  if (resource.status === "loading") {
    return <Loading label="Loading who has access." />;
  }
  if (resource.status === "error") {
    return <LoadError message={resource.message} onRetry={retry} />;
  }
  return (
    <LoadedSharePanel
      documentId={documentId}
      owner={owner}
      users={resource.data.users}
      initialShares={resource.data.shares}
    />
  );
}

function LoadedSharePanel({
  documentId,
  owner,
  users,
  initialShares,
}: SharePanelProps & { users: User[]; initialShares: Share[] }) {
  const [shares, setShares] = useState(initialShares);
  const [error, setError] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  // Requests run in order, so quick role changes cannot overtake each other.
  const queue = useRef(Promise.resolve());

  const candidates = users.filter(
    (user) =>
      user.id !== owner.id && !shares.some((share) => share.user.id === user.id),
  );

  function show(user: User, role: Role | undefined) {
    setShares((current) => {
      const exists = current.some((share) => share.user.id === user.id);
      if (!role) return current.filter((share) => share.user.id !== user.id);
      if (!exists) return [...current, { user, role }];
      return current.map((share) =>
        share.user.id === user.id ? { user, role } : share,
      );
    });
  }

  /** Shows the new role at once, and the previous one again if saving fails. */
  function change(user: User, role: Role | undefined) {
    const previous = shares.find((share) => share.user.id === user.id)?.role;
    show(user, role);
    setError(undefined);
    queue.current = queue.current.then(async () => {
      try {
        if (role) await putShare(documentId, user.id, { role });
        else await removeShare(documentId, user.id);
        // An earlier change that failed may have put the old role back.
        show(user, role);
      } catch (error) {
        show(user, previous);
        setError(
          `Could not change access for ${user.name}. ${errorMessage(error)}`,
        );
      }
    });
  }

  return (
    <>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-document text-3xl font-semibold"
      >
        Share document
      </h2>
      {candidates.length > 0 ? (
        <AddPerson
          candidates={candidates}
          onAdd={(user, role) => {
            change(user, role);
            // The form disappears with the last candidate, and focus with it.
            if (candidates.length === 1) heading.current?.focus();
          }}
        />
      ) : (
        <p className="mt-4 text-muted">Everyone already has access.</p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-alert">
          {error}
        </p>
      )}
      <h3 className="mt-8 font-semibold">People with access</h3>
      <ul className="mt-2 divide-y divide-rule border-y border-rule">
        <PersonRow user={owner}>
          <span className="text-sm text-muted">Owner</span>
        </PersonRow>
        {shares.map(({ user, role }) => (
          <PersonRow key={user.id} user={user}>
            <RoleSelect
              aria-label={`Access for ${user.name}`}
              value={role}
              onChange={(next) => change(user, next)}
            />
            <Button
              aria-label={`Remove ${user.name}`}
              onClick={() => {
                change(user, undefined);
                heading.current?.focus();
              }}
            >
              Remove
            </Button>
          </PersonRow>
        ))}
      </ul>
    </>
  );
}

function AddPerson({
  candidates,
  onAdd,
}: {
  candidates: User[];
  onAdd: (user: User, role: Role) => void;
}) {
  const [userId, setUserId] = useState<string>();
  const [role, setRole] = useState<Role>("viewer");
  // The chosen person leaves the list once they have access.
  const selected =
    candidates.find((user) => user.id === userId) ?? candidates[0];

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onAdd(selected, role);
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-wrap gap-3">
      <select
        aria-label="Person"
        value={selected.id}
        onChange={(event) => setUserId(event.target.value)}
        className="h-10 min-w-0 flex-1 rounded-md border border-rule bg-transparent px-2 text-sm transition-colors duration-200 hover:border-accent"
      >
        {candidates.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name} ({user.email})
          </option>
        ))}
      </select>
      <RoleSelect aria-label="Access" value={role} onChange={setRole} />
      <Button type="submit" variant="primary">
        Share
      </Button>
    </form>
  );
}

function PersonRow({
  user,
  children,
}: {
  user: User;
  children: ReactNode;
}) {
  return (
    <li className="flex animate-appear flex-wrap items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <PersonMark user={user} className="size-9" />
        <div className="min-w-0">
          <p className="truncate font-medium">{user.name}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </li>
  );
}
