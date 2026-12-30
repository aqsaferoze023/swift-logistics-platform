import { handle, rateLimit } from "@/server/middleware/api";
import { currentUser } from "@/server/middleware/auth";
import { trackingPayload } from "@/server/services/shipments";
import { findByTracking } from "@/server/services/tracking";

export const GET = handle<{ trackingNumber: string }>(async (req, { trackingNumber }) => {
  rateLimit(req, "track", 60);
  const shipment = await findByTracking(trackingNumber);
  return { tracking: await trackingPayload(shipment, await currentUser()) };
});
