import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, handle, parseBody, rateLimit } from "@/server/middleware/api";
import { ensureAdmin, hashPassword, publicUser, startSession } from "@/server/middleware/auth";
import { registerSchema } from "@/server/utils/validation";

export const POST = handle(async (req) => {
  rateLimit(req, "register", 10);
  const data = await parseBody(req, registerSchema);
  await ensureAdmin();
  const [user] = await db
    .insert(users)
    .values({ name: data.name, email: data.email, passwordHash: await hashPassword(data.password) })
    .onConflictDoNothing()
    .returning();
  if (!user) throw new ApiError(409, "An account with this email already exists.", { email: "Already registered" });
  const token = await startSession(user.id);
  return Response.json({ user: publicUser(user), token }, { status: 201 });
});
