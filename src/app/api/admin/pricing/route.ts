import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pricingRules } from "@/db/schema";
import { SERVICE_IDS } from "@/lib/constants";
import { handle, parseBody } from "@/server/middleware/api";
import { requireAdmin } from "@/server/middleware/auth";
import { getRules } from "@/server/services/pricing";

const amount = z.coerce.number().min(0, "Cannot be negative").max(10000);
const schema = z.object({
  service: z.enum(SERVICE_IDS),
  baseFee: amount,
  perKg: amount,
  includedKg: amount,
  intercityFee: amount,
  fuelPercent: amount.max(100),
  taxPercent: amount.max(100),
  maxKg: amount.min(1),
  etaDays: z.coerce.number().int().min(0).max(60),
  active: z.boolean(),
});

export const PATCH = handle(async (req) => {
  await requireAdmin();
  const { service, ...changes } = await parseBody(req, schema);
  await getRules();
  const [rule] = await db.update(pricingRules).set(changes).where(eq(pricingRules.service, service)).returning();
  return { rule };
});
