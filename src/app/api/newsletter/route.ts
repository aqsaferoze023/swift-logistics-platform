import { z } from "zod";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { handle, parseBody, rateLimit } from "@/server/middleware/api";

const schema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200) });

export const POST = handle(async (req) => {
  rateLimit(req, "newsletter", 6);
  const { email } = await parseBody(req, schema);
  const [row] = await db.insert(newsletterSubscribers).values({ email }).onConflictDoNothing().returning();
  return { message: row ? "You're on the list. Your address has been saved." : "You're already subscribed." };
});
