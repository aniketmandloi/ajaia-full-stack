import { and, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import type { Access, DocumentListResponse, TiptapDoc, User } from "@/shared/contract";
import { db } from "./db";
import { documents, shares, users } from "./db/schema";
import { ApiError } from "./http";

const summary = {
  id: documents.id,
  title: documents.title,
  updatedAt: documents.updatedAt,
  owner: users,
  access: sql<Access>`coalesce(${shares.role}::text, 'owner')`,
};

function visibleDocuments(userId: string, id?: string) {
  return and(
    id ? eq(documents.id, id) : undefined,
    or(eq(documents.ownerId, userId), isNotNull(shares.role)),
  );
}

function userShare(userId: string) {
  return and(eq(shares.documentId, documents.id), eq(shares.userId, userId));
}

export async function listDocuments(userId: string) {
  const rows = await db().select(summary).from(documents)
    .innerJoin(users, eq(users.id, documents.ownerId))
    .leftJoin(shares, userShare(userId))
    .where(visibleDocuments(userId))
    .orderBy(desc(documents.updatedAt));

  const result: DocumentListResponse = { owned: [], shared: [] };
  for (const row of rows) {
    const list = row.access === "owner" ? result.owned : result.shared;
    list.push({ ...row, updatedAt: row.updatedAt.toISOString() });
  }
  return result;
}

export async function requireDocument(userId: string, id: string) {
  const [document] = await db().select({
    ...summary,
    content: documents.content,
    version: documents.version,
  }).from(documents)
    .innerJoin(users, eq(users.id, documents.ownerId))
    .leftJoin(shares, userShare(userId))
    .where(visibleDocuments(userId, id));

  if (!document) throw new ApiError("not_found", "Document not found.");
  return document;
}

export async function createDocument(
  owner: User,
  title: string,
  content: TiptapDoc = { type: "doc", content: [{ type: "paragraph" }] },
) {
  const [document] = await db().insert(documents).values({
    ownerId: owner.id,
    title,
    content,
  }).returning({
    id: documents.id,
    title: documents.title,
    updatedAt: documents.updatedAt,
    content: documents.content,
    version: documents.version,
  });
  return { ...document, owner, access: "owner" };
}
