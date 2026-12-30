import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { shipments } from "@/db/schema";
import { ALL_STATUSES, type ShipmentStatus } from "@/lib/constants";
import { handle } from "@/server/middleware/api";
import { requireAdmin } from "@/server/middleware/auth";

export const GET = handle(async (req) => {
  await requireAdmin();
  const params = new URL(req.url).searchParams;
  const q = params.get("q")?.trim().slice(0, 100);
  const status = params.get("status") as ShipmentStatus | null;
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const rows = await db
    .select()
    .from(shipments)
    .where(
      and(
        status && ALL_STATUSES.includes(status) ? eq(shipments.status, status) : undefined,
        like
          ? or(
              ilike(shipments.trackingNumber, like),
              ilike(shipments.senderName, like),
              ilike(shipments.receiverName, like),
              ilike(shipments.pickupAddress, like),
              ilike(shipments.deliveryAddress, like),
            )
          : undefined,
      ),
    )
    .orderBy(desc(shipments.id))
    .limit(200);
  return { shipments: rows };
});
