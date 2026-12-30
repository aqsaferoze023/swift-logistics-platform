import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { shipments, users } from "@/db/schema";
import { handle } from "@/server/middleware/api";
import { requireAdmin } from "@/server/middleware/auth";

export const GET = handle(async () => {
  await requireAdmin();
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      createdAt: users.createdAt,
      shipments: count(shipments.id),
    })
    .from(users)
    .leftJoin(shipments, eq(shipments.userId, users.id))
    .groupBy(users.id)
    .orderBy(desc(users.id));
  return { users: rows };
});
