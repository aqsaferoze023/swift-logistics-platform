import { eq } from "drizzle-orm";
import { db } from "@/db";
import { shipments } from "@/db/schema";
import { ApiError } from "../middleware/api";

export async function findByTracking(raw: string) {
  const code = raw.trim().toUpperCase();
  if (!/^SW[A-Z0-9]{10}$/.test(code)) {
    throw new ApiError(400, "Tracking numbers look like SW followed by 10 letters or digits.");
  }
  const [shipment] = await db.select().from(shipments).where(eq(shipments.trackingNumber, code)).limit(1);
  if (!shipment) throw new ApiError(404, `We couldn't find a shipment with number ${code}.`);
  return shipment;
}
