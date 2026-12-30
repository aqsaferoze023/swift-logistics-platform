import { eq } from "drizzle-orm";
import { db } from "@/db";
import { shipments } from "@/db/schema";
import { CANCELLABLE } from "@/lib/constants";
import { ApiError, handle, parseBody, parseId } from "@/server/middleware/api";
import { requireUser } from "@/server/middleware/auth";
import { getEvents, getOwnedShipment, setStatus } from "@/server/services/shipments";
import { shipmentPatchSchema } from "@/server/utils/validation";

type P = { id: string };

export const GET = handle<P>(async (_req, { id }) => {
  const shipment = await getOwnedShipment(parseId(id), await requireUser());
  return { shipment, events: await getEvents(shipment.id) };
});

export const PATCH = handle<P>(async (req, { id }) => {
  const shipment = await getOwnedShipment(parseId(id), await requireUser());
  const data = await parseBody(req, shipmentPatchSchema);
  if ("action" in data) {
    return { shipment: await setStatus(shipment, "cancelled", "Cancelled by the customer.", shipment.pickupAddress) };
  }
  if (!CANCELLABLE.includes(shipment.status)) throw new ApiError(409, "Details can only be edited before pickup.");
  if (Object.keys(data).length === 0) throw new ApiError(400, "Nothing to update.");
  const [updated] = await db.update(shipments).set(data).where(eq(shipments.id, shipment.id)).returning();
  return { shipment: updated };
});

/** Permanently removes a cancelled shipment from the history. */
export const DELETE = handle<P>(async (_req, { id }) => {
  const shipment = await getOwnedShipment(parseId(id), await requireUser());
  if (shipment.status !== "cancelled") throw new ApiError(409, "Only cancelled shipments can be deleted. Cancel it first.");
  await db.delete(shipments).where(eq(shipments.id, shipment.id));
  return { ok: true };
});
