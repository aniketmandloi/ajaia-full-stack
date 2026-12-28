"use client";

import { useRef, useState } from "react";
import { errorMessage } from "@/client/api";
import { MAX_TITLE_LENGTH } from "@/shared/contract";

export function TitleField({
  title,
  editable,
  onRename,
}: {
  title: string;
  editable: boolean;
  onRename: (title: string) => Promise<unknown>;
}) {
  const [value, setValue] = useState(title);
  const [error, setError] = useState<string>();
  const saved = useRef(title);
  const cancelled = useRef(false);

  async function commit() {
    const next = value.trim();
    if (cancelled.current || next === "") {
      cancelled.current = false;
      setValue(saved.current);
      return;
    }
    setValue(next);
    if (next === saved.current) return;
    setError(undefined);
    try {
      await onRename(next);
      saved.current = next;
    } catch (error) {
      setError(`Could not rename the document. ${errorMessage(error)}`);
    }
  }

  const className = "w-full truncate font-document text-2xl font-semibold sm:text-3xl";
  if (!editable) return <h1 className={className}>{title}</h1>;

  return (
    <div>
      <input
        aria-label="Document title"
        value={value}
        maxLength={MAX_TITLE_LENGTH}
        onChange={(event) => setValue(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          // Enter also confirms text in input methods such as Japanese.
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            cancelled.current = true;
            event.currentTarget.blur();
          }
        }}
        className={`${className} -mx-2 rounded-md px-2 transition-colors duration-200 hover:bg-hover`}
      />
      {error && (
        <p role="alert" className="mt-1 text-sm text-alert">
          {error}
        </p>
      )}
    </div>
  );
}
