import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, handle, parseBody, rateLimit } from "@/server/middleware/api";
import { ensureAdmin, publicUser, startSession, verifyPassword } from "@/server/middleware/auth";
import { loginSchema } from "@/server/utils/validation";

export const POST = handle(async (req) => {
  rateLimit(req, "login", 15);
  const data = await parseBody(req, loginSchema);
  await ensureAdmin();
  const [user] = await db.select().from(users).where(eq(users.email, data.email)).limit(1);
  if (!user || !(await verifyPassword(data.password, user.passwordHash))) {
    throw new ApiError(401, "Incorrect email or password.");
  }
  const token = await startSession(user.id);
  return { user: publicUser(user), token };
});
