import { useEffect, useState } from "react";
import { ApiError, errorMessage } from "./api";

type Resource<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string; code?: ApiError["code"] };

/** Loads data on mount. `load` must keep the same identity between renders. */
export function useResource<T>(load: () => Promise<T>) {
  const [resource, setResource] = useState<Resource<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setResource({ status: "ready", data }),
      (error) =>
        active &&
        setResource({
          status: "error",
          message: errorMessage(error),
          code: error instanceof ApiError ? error.code : undefined,
        }),
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);

  function retry() {
    setResource({ status: "loading" });
    setAttempt((current) => current + 1);
  }

  return { resource, retry };
}
