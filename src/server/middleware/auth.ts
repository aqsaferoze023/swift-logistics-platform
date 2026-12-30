import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { ApiError } from "./api";

const COOKIE = "swift_token";
const MAX_AGE = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new ApiError(500, "JWT_SECRET (32+ characters) is not configured on the server.");
  return new TextEncoder().encode(value);
}

export const publicUser = (u: User) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  address: u.address,
  company: u.company,
  emailUpdates: u.emailUpdates,
  role: u.role,
  createdAt: u.createdAt.toISOString(),
});

async function cookieOptions(maxAge: number) {
  const https = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  // Over HTTPS the app may run inside an embedded preview frame, which needs a partitioned SameSite=None cookie.
  return {
    httpOnly: true,
    path: "/",
    maxAge,
    secure: https,
    sameSite: https ? ("none" as const) : ("lax" as const),
    partitioned: https,
  };
}

export async function startSession(userId: number) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, await cookieOptions(MAX_AGE));
  return token;
}

export async function endSession() {
  (await cookies()).set(COOKIE, "", await cookieOptions(0));
}

/** Reads the JWT from the httpOnly cookie, or an `Authorization: Bearer` header for API clients. */
export async function currentUser(): Promise<User | null> {
  const bearer = (await headers()).get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const token = bearer ?? (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  let id: number;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    id = Number(payload.sub);
  } catch {
    return null;
  }
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "Please log in to continue.");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new ApiError(403, "Administrator access is required.");
  return user;
}

export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

/** Creates the administrator from ADMIN_EMAIL / ADMIN_PASSWORD on first use. */
export async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) return;
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return;
  await db
    .insert(users)
    .values({ name: "Swift Admin", email, passwordHash: await hashPassword(password), role: "admin" })
    .onConflictDoNothing();
}
