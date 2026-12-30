import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { shipments } from "@/db/schema";
import { handle, parseBody, rateLimit } from "@/server/middleware/api";
import { requireUser } from "@/server/middleware/auth";
import { createShipment } from "@/server/services/shipments";
import { shipmentSchema } from "@/server/utils/validation";

export const GET = handle(async () => {
  const user = await requireUser();
  const rows = await db.select().from(shipments).where(eq(shipments.userId, user.id)).orderBy(desc(shipments.id));
  return { shipments: rows };
});

export const POST = handle(async (req) => {
  rateLimit(req, "book", 30);
  const user = await requireUser();
  const data = await parseBody(req, shipmentSchema);
  const shipment = await createShipment(user, data);
  return Response.json({ shipment }, { status: 201 });
});
