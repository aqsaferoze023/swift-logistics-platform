import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { notifications, supportTickets } from "@/db/schema";
import { TICKET_STATUSES } from "@/lib/constants";
import { ApiError, handle, parseBody, parseId } from "@/server/middleware/api";
import { requireUser } from "@/server/middleware/auth";

const schema = z.object({
  message: z.string().trim().max(2000).optional(),
  status: z.enum(TICKET_STATUSES).optional(),
});

/** Reply to a ticket (owner or admin). Only admins can set the status. */
export const PATCH = handle<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  const data = await parseBody(req, schema);
  const [ticket] = await db.select().from(supportTickets).where(eq(supportTickets.id, parseId(id))).limit(1);
  if (!ticket || (user.role !== "admin" && ticket.userId !== user.id)) throw new ApiError(404, "Ticket not found.");
  const isAdmin = user.role === "admin";
  if (data.status && !isAdmin) throw new ApiError(403, "Only support staff can change ticket status.");
  if (!data.message && !data.status) throw new ApiError(400, "Write a reply first.", { message: "Required" });
  if (!isAdmin && ticket.status === "closed") throw new ApiError(409, "This ticket is closed. Please open a new one.");

  const reply = data.message
    ? { author: isAdmin ? "Swift Support" : user.name, role: user.role, message: data.message, at: new Date().toISOString() }
    : null;
  const [updated] = await db
    .update(supportTickets)
    .set({
      ...(reply ? { replies: sql`${supportTickets.replies} || ${JSON.stringify([reply])}::jsonb` } : {}),
      status: data.status ?? (isAdmin ? "in_progress" : "open"),
    })
    .where(eq(supportTickets.id, ticket.id))
    .returning();
  if (isAdmin && ticket.userId) {
    await db.insert(notifications).values({
      userId: ticket.userId,
      title: reply ? "Support replied" : "Support ticket updated",
      body: `“${ticket.subject}” is ${updated.status.replace("_", " ")}.`,
      href: "/support#tickets",
    });
  }
  return { ticket: updated };
});
