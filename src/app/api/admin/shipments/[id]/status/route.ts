import { z } from "zod";
import { ALL_STATUSES, STATUS_LABELS } from "@/lib/constants";
import { handle, parseBody, parseId } from "@/server/middleware/api";
import { requireAdmin } from "@/server/middleware/auth";
import { getOwnedShipment, setStatus } from "@/server/services/shipments";

const schema = z.object({
  status: z.enum(ALL_STATUSES),
  note: z.string().trim().max(300).optional(),
  location: z.string().trim().max(200).optional(),
});

export const PATCH = handle<{ id: string }>(async (req, { id }) => {
  const admin = await requireAdmin();
  const data = await parseBody(req, schema);
  const shipment = await getOwnedShipment(parseId(id), admin);
  return {
    shipment: await setStatus(shipment, data.status, data.note || `${STATUS_LABELS[data.status]}.`, data.location ?? ""),
  };
});
