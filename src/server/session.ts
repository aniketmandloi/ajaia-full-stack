import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "./db";
import { users } from "./db/schema";
import { ApiError } from "./http";

export const cookie = {
  name: "ajaia_session",
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

function sign(payload: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is required");
  return Buffer.from(createHmac("sha256", secret).update(payload).digest("base64url"));
}

export function sessionCookie(userId: string) {
  const expires = new Date(Date.now() + 7 * 86400000);
  const payload = `${userId}.${expires.getTime()}`;
  return { ...cookie, expires, value: `${payload}.${sign(payload)}` };
}

export async function findUser(id: string) {
  const [user] = await db().select().from(users).where(eq(users.id, id));
  return user;
}

export async function requireUser(request: NextRequest) {
  const value = request.cookies.get(cookie.name)?.value ?? "";
  const [id, expiry, signature] = value.split(".");
  const expected = sign(`${id}.${expiry}`);
  const actual = Buffer.from(signature ?? "");
  const unauthorized = new ApiError("unauthorized", "Please sign in.");
  if (
    value !== `${id}.${expiry}.${signature}` ||
    actual.length !== expected.length ||
    !timingSafeEqual(expected, actual) ||
    Number(expiry) <= Date.now()
  ) throw unauthorized;

  const user = await findUser(id);
  if (!user) throw unauthorized;
  return user;
}
