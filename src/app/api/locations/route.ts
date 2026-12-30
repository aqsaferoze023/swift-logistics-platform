import { handle, rateLimit } from "@/server/middleware/api";

/** Address autocomplete proxy. Active only when MAPBOX_ACCESS_TOKEN is set. */
export const GET = handle(async (req) => {
  const token = process.env.MAPBOX_ACCESS_TOKEN;
  if (!token) return { configured: false, suggestions: [] };
  rateLimit(req, "locations", 90);
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 200) ?? "";
  if (q.length < 3) return { configured: true, suggestions: [] };
  const url = `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(q)}&autocomplete=true&limit=5&access_token=${token}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null);
  if (!res?.ok) return { configured: true, suggestions: [] };
  const data = (await res.json()) as { features?: { properties?: { full_address?: string; name?: string } }[] };
  return {
    configured: true,
    suggestions: (data.features ?? []).map((f) => f.properties?.full_address ?? f.properties?.name).filter(Boolean),
  };
});
