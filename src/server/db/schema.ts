import {
  index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid,
} from "drizzle-orm/pg-core";
import { roleSchema, type TiptapDoc } from "@/shared/contract";

export const users = pgTable("users", {
  id: uuid().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
});

export const documents = pgTable("documents", {
  id: uuid().defaultRandom().primaryKey(),
  ownerId: uuid("owner_id").notNull().references(() => users.id),
  title: text().notNull(),
  content: jsonb().$type<TiptapDoc>().notNull(),
  version: integer().notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shareRole = pgEnum("share_role", roleSchema.enum);

export const shares = pgTable("document_shares", {
  documentId: uuid("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id),
  role: shareRole().notNull(),
}, (table) => [
  primaryKey({ columns: [table.documentId, table.userId] }),
  index("shares_user_idx").on(table.userId),
]);
