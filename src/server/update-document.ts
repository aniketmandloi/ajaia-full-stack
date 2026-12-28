import { getSchema } from "@tiptap/core";
import { and, eq, exists, sql } from "drizzle-orm";
import { MAX_CONTENT_BYTES, type TiptapDoc, type UpdateDocumentRequest } from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";
import { db } from "./db";
import { documents, shares } from "./db/schema";
import { requireDocument } from "./documents";
import { ApiError } from "./http";

const schema = getSchema(editorExtensions);

function validate(content: TiptapDoc) {
  if (Buffer.byteLength(JSON.stringify(content)) > MAX_CONTENT_BYTES) {
    throw new ApiError("file_too_large", "Document content is too large.");
  }
  try {
    schema.nodeFromJSON(content).check();
  } catch {
    throw new ApiError("validation_failed", "Invalid document content.");
  }
}

export async function updateDocument(userId: string, id: string, change: UpdateDocumentRequest) {
  const { owner, access } = await requireDocument(userId, id);
  const forbidden = new ApiError("forbidden", "You cannot edit this document.");
  if (access === "viewer") throw forbidden;
  if ("content" in change) validate(change.content);

  // A share can be revoked between the access check and the write.
  const canEdit = access === "owner" ? eq(documents.ownerId, userId) : exists(
    db().select().from(shares).where(and(
      eq(shares.documentId, documents.id),
      eq(shares.userId, userId),
      eq(shares.role, "editor"),
    )),
  );
  const fields = "title" in change
    ? { title: change.title }
    : { content: change.content, version: sql`${documents.version} + 1` };
  const [saved] = await db().update(documents)
    .set({ ...fields, updatedAt: sql`now()` })
    .where(and(
      eq(documents.id, id),
      canEdit,
      "version" in change ? eq(documents.version, change.version) : undefined,
    ))
    .returning();

  if (!saved) {
    const current = await requireDocument(userId, id);
    if (current.access === "viewer") throw forbidden;
    throw new ApiError("version_conflict", "This document has changed since you opened it.");
  }
  const { title, updatedAt, version, content } = saved;
  return { id: saved.id, title, updatedAt, version, content, owner, access };
}
