import { handle, parseBody, rateLimit } from "@/server/middleware/api";
import { calculatePrice } from "@/server/services/pricing";
import { quoteSchema } from "@/server/utils/validation";

export const POST = handle(async (req) => {
  rateLimit(req, "quote", 120);
  return { quote: await calculatePrice(await parseBody(req, quoteSchema)) };
});
