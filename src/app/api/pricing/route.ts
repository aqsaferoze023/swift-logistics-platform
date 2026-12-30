import { handle } from "@/server/middleware/api";
import { getRules } from "@/server/services/pricing";

export const dynamic = "force-dynamic";

export const GET = handle(async () => ({ rules: await getRules() }));
