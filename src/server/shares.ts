import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import type { Role } from "@/shared/contract";
import { db } from "./db";
import { shares, users } from "./db/schema";
import { requireDocument } from "./documents";
import { ApiError } from "./http";
import { findUser, requireUser } from "./session";

export async function requireOwner(request: NextRequest, id: string) {
  const user = await requireUser(request);
  const document = await requireDocument(user.id, id);
  if (document.access !== "owner") {
    throw new ApiError("forbidden", "Only the owner can manage sharing.");
  }
  return user;
}

export function listShares(id: string) {
  return db().select({ user: users, role: shares.role }).from(shares)
    .innerJoin(users, eq(users.id, shares.userId))
    .where(eq(shares.documentId, id))
    .orderBy(users.name);
}

export async function grant(documentId: string, ownerId: string, userId: string, role: Role) {
  const user = await findUser(userId);
  if (!user) throw new ApiError("validation_failed", "This user does not exist.");
  if (user.id === ownerId) {
    throw new ApiError("validation_failed", "You already own this document.");
  }
  await db().insert(shares).values({ documentId, userId, role })
    .onConflictDoUpdate({ target: [shares.documentId, shares.userId], set: { role } });
  return { user, role };
}

export async function revoke(documentId: string, userId: string) {
  await db().delete(shares).where(and(
    eq(shares.documentId, documentId),
    eq(shares.userId, userId),
  ));
}
