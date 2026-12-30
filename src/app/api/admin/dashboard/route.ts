import { count, desc, inArray, ne, sum } from "drizzle-orm";
import { db } from "@/db";
import { newsletterSubscribers, shipments, supportTickets, users } from "@/db/schema";
import { handle } from "@/server/middleware/api";
import { requireAdmin } from "@/server/middleware/auth";

export const GET = handle(async () => {
  await requireAdmin();
  const [byStatus, [userCount], [revenue], [openTickets], [subscribers], recent] = await Promise.all([
    db.select({ status: shipments.status, total: count() }).from(shipments).groupBy(shipments.status),
    db.select({ total: count() }).from(users),
    db.select({ total: sum(shipments.price) }).from(shipments).where(ne(shipments.status, "cancelled")),
    db.select({ total: count() }).from(supportTickets).where(inArray(supportTickets.status, ["open", "in_progress"])),
    db.select({ total: count() }).from(newsletterSubscribers),
    db.select().from(shipments).orderBy(desc(shipments.id)).limit(6),
  ]);
  return {
    users: userCount.total,
    shipments: byStatus.reduce((s, r) => s + r.total, 0),
    bookedValue: Number(revenue.total ?? 0),
    openTickets: openTickets.total,
    subscribers: subscribers.total,
    byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r.total])),
    recent,
  };
});
