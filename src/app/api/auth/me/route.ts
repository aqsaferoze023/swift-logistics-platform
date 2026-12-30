import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, handle, parseBody, rateLimit } from "@/server/middleware/api";
import { currentUser, hashPassword, publicUser, requireUser, verifyPassword } from "@/server/middleware/auth";
import { profileSchema } from "@/server/utils/validation";

export const GET = handle(async () => {
  const user = await currentUser();
  return { user: user ? publicUser(user) : null };
});

export const PATCH = handle(async (req) => {
  const user = await requireUser();
  const { currentPassword, newPassword, ...profile } = await parseBody(req, profileSchema);
  const changes: Partial<typeof users.$inferInsert> = { ...profile };
  if (newPassword) {
    rateLimit(req, "password", 8);
    if (!currentPassword || !(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new ApiError(400, "Your current password is incorrect.", { currentPassword: "Incorrect password" });
    }
    changes.passwordHash = await hashPassword(newPassword);
  }
  if (Object.keys(changes).length === 0) throw new ApiError(400, "Nothing to update.");
  const [updated] = await db.update(users).set(changes).where(eq(users.id, user.id)).returning();
  return { user: publicUser(updated) };
});
