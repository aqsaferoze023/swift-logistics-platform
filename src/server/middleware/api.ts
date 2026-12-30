import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

type Ctx<P> = { params: Promise<P> };

/** Wraps a route handler with consistent JSON error handling. */
export function handle<P = Record<string, never>>(fn: (req: Request, params: P) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      // Mutations must be JSON: cross-site forms cannot send this without a CORS preflight (CSRF guard).
      if (["POST", "PATCH", "PUT"].includes(req.method) && !req.headers.get("content-type")?.includes("application/json")) {
        throw new ApiError(415, "Requests must use application/json.");
      }
      const result = await fn(req, (await ctx.params) as P);
      return result instanceof Response ? result : NextResponse.json(result);
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message, fields: error.fields }, { status: error.status });
      }
      if (error instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
        return NextResponse.json({ error: "Please check the highlighted fields.", fields }, { status: 400 });
      }
      console.error(error);
      return NextResponse.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
    }
  };
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "Invalid JSON body.");
  }
  return schema.parse(body);
}

export function parseId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new ApiError(404, "Not found.");
  return id;
}

const hits = new Map<string, { count: number; reset: number }>();

/** Simple in-memory rate limit (per server instance). */
export function rateLimit(req: Request, bucket: string, max: number, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  if (++entry.count > max) throw new ApiError(429, "Too many requests. Please wait a minute and try again.");
}
