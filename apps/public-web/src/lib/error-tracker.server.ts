import { PostHog, type EventMessage } from "posthog-node";
import { redact } from "./redact";

function redactEvent(event: EventMessage | null) {
  for (const exception of event?.properties?.$exception_list ?? []) {
    if (typeof exception.value === "string") exception.value = redact(exception.value);
  }
  return event;
}

// A runtime key of its own, so server errors work without turning on browser replay.
const key = process.env.PUBLIC_WEB_POSTHOG_KEY;
const client = key ? new PostHog(key, { host: "https://eu.i.posthog.com", beforeSend: redactEvent }) : undefined;

const windowMs = 10 * 60_000;
const maxPerWindow = 100;
let windowStart = 0;
const reported = new Set<string>();

/** A backend outage fails several calls per page view, which would use up the monthly event quota. */
// shortcut: counted per process, so event totals understate outages; use PostHog's rate limit if we run many containers.
function shouldReport(error: unknown, properties: Record<string, unknown>) {
  const now = Date.now();
  if (now - windowStart > windowMs) {
    windowStart = now;
    reported.clear();
  }
  const id = `${error} ${JSON.stringify(properties)}`;
  if (reported.size >= maxPerWindow || reported.has(id)) return false;
  reported.add(id);
  return true;
}

/** Never pass personal data in `properties`. */
export function trackError(error: unknown, properties: Record<string, unknown>) {
  if (!client || !shouldReport(error, properties)) return;
  // Sent at once, so a container stop loses nothing that was queued.
  void client
    .captureExceptionImmediate(error, {
      properties: { app: "storefront-server", environment: process.env.NODE_ENV, ...properties },
    })
    .catch(() => undefined);
}
