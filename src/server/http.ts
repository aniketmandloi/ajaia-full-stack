import { ZodError } from "zod";
import { ERROR_STATUS, type ErrorCode, type ErrorResponse } from "@/shared/contract";

export class ApiError extends Error {
  constructor(readonly code: ErrorCode, message: string) {
    super(message);
  }
}

export async function body(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError("validation_failed", "Expected a JSON body.");
  }
}

export async function handle(action: () => Promise<Response>) {
  try {
    return await action();
  } catch (error) {
    let failure: ApiError;
    if (error instanceof ApiError) {
      failure = error;
    } else if (error instanceof ZodError) {
      failure = new ApiError("validation_failed", error.issues[0].message);
    } else {
      console.error("API request failed", error);
      failure = new ApiError("internal_error", "Something went wrong.");
    }
    const { code, message } = failure;
    return Response.json({ error: { code, message } } satisfies ErrorResponse, {
      status: ERROR_STATUS[code],
    });
  }
}
