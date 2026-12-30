import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { handle } from "@/server/middleware/api";
import { requireUser } from "@/server/middleware/auth";

export const GET = handle(async () => {
  const user = await requireUser();
  const rows = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.id)).limit(20);
  return { notifications: rows };
});

/** Marks all of the user's notifications as read. */
export const PATCH = handle(async () => {
  const user = await requireUser();
  await db
    .update(notifications)
    .set({ read: true })
    .where(and(eq(notifications.userId, user.id), eq(notifications.read, false)));
  return { ok: true };
});
