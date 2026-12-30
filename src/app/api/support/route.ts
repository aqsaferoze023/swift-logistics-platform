import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { shipments, supportTickets } from "@/db/schema";
import { ApiError, handle, parseBody, rateLimit } from "@/server/middleware/api";
import { currentUser, requireUser } from "@/server/middleware/auth";
import { supportSchema } from "@/server/utils/validation";

/** Customers see their own tickets; admins see all of them. */
export const GET = handle(async () => {
  const user = await requireUser();
  const tickets = await db
    .select()
    .from(supportTickets)
    .where(user.role === "admin" ? undefined : eq(supportTickets.userId, user.id))
    .orderBy(desc(supportTickets.updatedAt))
    .limit(200);
  return { tickets };
});

export const POST = handle(async (req) => {
  rateLimit(req, "support", 8);
  const { trackingNumber, ...data } = await parseBody(req, supportSchema);
  const user = await currentUser();
  let shipmentId: number | null = null;
  if (trackingNumber) {
    const code = trackingNumber.toUpperCase();
    const [match] = await db
      .select({ id: shipments.id })
      .from(shipments)
      .where(and(eq(shipments.trackingNumber, code)))
      .limit(1);
    if (!match) throw new ApiError(400, "That tracking number doesn't exist.", { trackingNumber: "Not found" });
    shipmentId = match.id;
  }
  const [ticket] = await db
    .insert(supportTickets)
    .values({
      ...data,
      subject: trackingNumber ? `${data.subject} (${trackingNumber.toUpperCase()})` : data.subject,
      userId: user?.id ?? null,
      shipmentId,
    })
    .returning();
  return Response.json({ ticket }, { status: 201 });
});
