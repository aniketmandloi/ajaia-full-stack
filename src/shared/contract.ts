import type { JSONContent } from "@tiptap/core";
import { z } from "zod";

export const DEFAULT_TITLE = "Untitled document";
export const MAX_TITLE_LENGTH = 200;

export const IMPORT_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
/** Both limits stay below the 4.5 MB request limit of Vercel Functions. */
export const MAX_CONTENT_BYTES = 4 * 1024 * 1024;

// guid() rather than uuid(): Postgres accepts any 128-bit value, and uuid()
// would reject hand-written seed ids that have no RFC version bits.
const idSchema = z.guid();

const titleSchema = z
  .string()
  .trim()
  .min(1, "Title cannot be empty")
  .max(MAX_TITLE_LENGTH, `Title cannot exceed ${MAX_TITLE_LENGTH} characters`);

export type TiptapDoc = JSONContent & { type: "doc" };

/**
 * Checks the outer shape only. The server must also validate the nodes against
 * the schema built from `editorExtensions` before storing content.
 */
export const tiptapDocSchema = z.custom<TiptapDoc>(
  (value) =>
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "doc" &&
    "content" in value &&
    Array.isArray(value.content),
  "Content must be a Tiptap document",
);

export const userSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.email(),
});
export type User = z.infer<typeof userSchema>;

/** What an owner can grant. */
export const roleSchema = z.enum(["viewer", "editor"]);
export type Role = z.infer<typeof roleSchema>;

/** What the current user has. */
export const accessSchema = z.enum(["owner", ...roleSchema.options]);
export type Access = z.infer<typeof accessSchema>;

export const documentSummarySchema = z.object({
  id: idSchema,
  title: z.string(),
  owner: userSchema,
  access: accessSchema,
  updatedAt: z.iso.datetime(),
});
export type DocumentSummary = z.infer<typeof documentSummarySchema>;

/** Named to avoid shadowing the DOM's global `Document`. */
export const documentDetailSchema = documentSummarySchema.extend({
  content: tiptapDocSchema,
  version: z.int().positive(),
});
export type DocumentDetail = z.infer<typeof documentDetailSchema>;

export const shareSchema = z.object({ user: userSchema, role: roleSchema });
export type Share = z.infer<typeof shareSchema>;

// Route parameters

export const documentParamsSchema = z.object({ id: idSchema });
export const shareParamsSchema = z.object({ id: idSchema, userId: idSchema });

// Request bodies

/** POST /api/session */
export const createSessionRequestSchema = z.object({ userId: idSchema });
export type CreateSessionRequest = z.infer<typeof createSessionRequestSchema>;

/** POST /api/documents */
export const createDocumentRequestSchema = z.object({
  title: titleSchema.default(DEFAULT_TITLE),
});
export type CreateDocumentRequest = z.input<typeof createDocumentRequestSchema>;

/**
 * PATCH /api/documents/:id. Renaming and saving content are separate requests:
 * only content is versioned, so a rename never conflicts with someone typing.
 */
export const updateDocumentRequestSchema = z.union([
  z.strictObject({ title: titleSchema }),
  z.strictObject({
    content: tiptapDocSchema,
    version: z.int().positive(),
  }),
]);
export type UpdateDocumentRequest = z.infer<typeof updateDocumentRequestSchema>;

/** PUT /api/documents/:id/shares/:userId */
export const putShareRequestSchema = z.object({ role: roleSchema });
export type PutShareRequest = z.infer<typeof putShareRequestSchema>;

/** POST /api/documents/import: name of the multipart field holding the file. */
export const IMPORT_FILE_FIELD = "file";

// Responses

/** GET /api/users */
export const usersResponseSchema = z.object({ users: z.array(userSchema) });

/** GET and POST /api/session */
export const sessionResponseSchema = z.object({ user: userSchema });

/** GET /api/documents */
export const documentListResponseSchema = z.object({
  owned: z.array(documentSummarySchema),
  shared: z.array(documentSummarySchema),
});
export type DocumentListResponse = z.infer<typeof documentListResponseSchema>;

/** POST /api/documents, POST /api/documents/import, GET and PATCH /api/documents/:id */
export const documentResponseSchema = z.object({
  document: documentDetailSchema,
});

/** GET /api/documents/:id/shares */
export const sharesResponseSchema = z.object({ shares: z.array(shareSchema) });

/** PUT /api/documents/:id/shares/:userId */
export const shareResponseSchema = z.object({ share: shareSchema });

// Errors

export const ERROR_STATUS = {
  validation_failed: 400,
  unauthorized: 401,
  /** The user can see the document, but their role is too low. */
  forbidden: 403,
  /** Also returned when the user has no access, so ids do not leak. */
  not_found: 404,
  version_conflict: 409,
  file_too_large: 413,
  unsupported_file_type: 415,
  internal_error: 500,
} as const;
export type ErrorCode = keyof typeof ERROR_STATUS;

/** Every failed request. `message` is safe to show to the user. */
export const errorResponseSchema = z.object({
  error: z.object({
    code: z.enum(Object.keys(ERROR_STATUS) as [ErrorCode, ...ErrorCode[]]),
    message: z.string(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
