import type { z } from "zod";
import {
  documentListResponseSchema,
  documentResponseSchema,
  errorResponseSchema,
  IMPORT_FILE_FIELD,
  sessionResponseSchema,
  shareResponseSchema,
  sharesResponseSchema,
  usersResponseSchema,
  type CreateDocumentRequest,
  type CreateSessionRequest,
  type ErrorCode,
  type PutShareRequest,
  type TiptapDoc,
  type UpdateDocumentRequest,
} from "@/shared/contract";

const UNEXPECTED_MESSAGE = "Something went wrong. Try again.";

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | "network_error",
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** A message that can be shown to the user, whatever was thrown. */
export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : UNEXPECTED_MESSAGE;
}

async function send(path: string, init?: RequestInit) {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new ApiError(
      "network_error",
      "Could not reach the server. Check your connection and try again.",
    );
  }
  if (response.ok) return response;

  // A full page load, so that no state of the previous session survives.
  if (response.status === 401) window.location.assign("/login");

  // The hosting platform can fail before our code runs, with a non-JSON body.
  const body = errorResponseSchema.safeParse(
    await response.json().catch(() => null),
  );
  throw body.success
    ? new ApiError(body.data.error.code, body.data.error.message)
    : new ApiError("internal_error", UNEXPECTED_MESSAGE);
}

async function request<Schema extends z.ZodType>(
  schema: Schema,
  path: string,
  init?: RequestInit,
): Promise<z.output<Schema>> {
  const response = await send(path, init);
  return schema.parse(await response.json());
}

function json(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export async function getUsers() {
  return (await request(usersResponseSchema, "/api/users")).users;
}

export async function getSession() {
  return (await request(sessionResponseSchema, "/api/session")).user;
}

export async function signIn(body: CreateSessionRequest) {
  const init = json("POST", body);
  return (await request(sessionResponseSchema, "/api/session", init)).user;
}

export function listDocuments() {
  return request(documentListResponseSchema, "/api/documents");
}

export async function createDocument(body: CreateDocumentRequest = {}) {
  const init = json("POST", body);
  return (await request(documentResponseSchema, "/api/documents", init))
    .document;
}

export async function importDocument(file: File) {
  const body = new FormData();
  body.set(IMPORT_FILE_FIELD, file);
  const init = { method: "POST", body };
  return (await request(documentResponseSchema, "/api/documents/import", init))
    .document;
}

export async function getDocument(id: string) {
  return (await request(documentResponseSchema, `/api/documents/${id}`))
    .document;
}

/** The document as a Markdown file, named after its title. */
export async function exportDocument(id: string) {
  const response = await send(`/api/documents/${id}/export`);
  const header = response.headers.get("Content-Disposition") ?? "";
  const name = /filename\*=UTF-8''(\S+)/.exec(header)?.[1];
  const blob = await response.blob();
  return new File([blob], name ? decodeURIComponent(name) : "document.md", {
    type: blob.type,
  });
}

async function updateDocument(id: string, body: UpdateDocumentRequest) {
  const init = json("PATCH", body);
  return (await request(documentResponseSchema, `/api/documents/${id}`, init))
    .document;
}

export function renameDocument(id: string, title: string) {
  return updateDocument(id, { title });
}

/** `version` is the one the content was based on. */
export function saveContent(id: string, content: TiptapDoc, version: number) {
  return updateDocument(id, { content, version });
}

export async function getShares(id: string) {
  return (await request(sharesResponseSchema, `/api/documents/${id}/shares`))
    .shares;
}

/** Grants access, or changes the role of someone who already has it. */
export async function putShare(
  id: string,
  userId: string,
  body: PutShareRequest,
) {
  const path = `/api/documents/${id}/shares/${userId}`;
  return (await request(shareResponseSchema, path, json("PUT", body))).share;
}

export async function removeShare(id: string, userId: string) {
  await send(`/api/documents/${id}/shares/${userId}`, { method: "DELETE" });
}
