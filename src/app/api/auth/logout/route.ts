import { handle } from "@/server/middleware/api";
import { endSession } from "@/server/middleware/auth";

export const POST = handle(async () => {
  await endSession();
  return { ok: true };
});
