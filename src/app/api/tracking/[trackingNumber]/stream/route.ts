import { handle, rateLimit } from "@/server/middleware/api";
import { currentUser } from "@/server/middleware/auth";
import { trackingPayload } from "@/server/services/shipments";
import { findByTracking } from "@/server/services/tracking";

export const dynamic = "force-dynamic";

/** Server-Sent Events: pushes a new tracking payload whenever the shipment changes. */
export const GET = handle<{ trackingNumber: string }>(async (req, { trackingNumber }) => {
  rateLimit(req, "stream", 30);
  const first = await findByTracking(trackingNumber);
  const viewer = await currentUser();
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      let last = "";
      const startedAt = Date.now();
      const stop = () => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        try {
          controller.close();
        } catch {
          // already closed by the client
        }
      };
      const tick = async () => {
        try {
          const shipment = await findByTracking(first.trackingNumber);
          const payload = JSON.stringify(await trackingPayload(shipment, viewer));
          if (closed) return;
          controller.enqueue(encoder.encode(payload !== last ? `data: ${payload}\n\n` : ": ping\n\n"));
          last = payload;
          // EventSource reconnects automatically, so recycle long-lived connections.
          if (Date.now() - startedAt > 5 * 60_000) return stop();
          timer = setTimeout(tick, 3000);
        } catch {
          stop();
        }
      };
      req.signal.addEventListener("abort", stop);
      void tick();
    },
    cancel() {
      closed = true;
      clearTimeout(timer);
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
});
