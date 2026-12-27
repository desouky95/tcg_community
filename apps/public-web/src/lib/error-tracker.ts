import type { CaptureResult } from "posthog-js";
import { redact, requestPath, withoutQuery } from "./redact";

// Public by design. The PostHog project is in the EU region.
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

function beforeSend(event: CaptureResult | null) {
  if (!event) return null;
  const { properties } = event;
  for (const [name, value] of Object.entries(properties)) {
    if (typeof value === "string" && /^https?:\/\//.test(value)) properties[name] = withoutQuery(value);
  }
  for (const exception of properties.$exception_list ?? []) {
    if (exception.value) exception.value = redact(exception.value);
  }
  return event;
}

const spokenAttributes = new Set(["alt", "aria-label", "aria-description", "content", "placeholder", "title"]);

function maskAttribute(name: string, value: string, element?: Element) {
  if (spokenAttributes.has(name)) return "***";
  return name === "href" && element?.tagName === "A" ? withoutQuery(value) : value;
}

async function start(token: string) {
  const { posthog } = await import("posthog-js");
  posthog.init(token, {
    api_host: "https://eu.i.posthog.com",
    defaults: "2026-08-30",
    // No cookies or browser storage: the cookie policy promises necessary cookies only.
    persistence: "memory",
    person_profiles: "never",
    capture_exceptions: true,
    // Errors and their replay only, no product analytics.
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    capture_performance: false,
    disable_surveys: true,
    advanced_disable_feature_flags: true,
    enable_recording_console_log: false,
    before_send: beforeSend,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: "*",
      maskAttributeFn: maskAttribute,
      maskCapturedNetworkRequestFn: (request) => ({ ...request, name: request.name && withoutQuery(request.name) }),
      recordBody: false,
      recordHeaders: false,
    },
  });
  posthog.register({ app: "storefront", environment: process.env.NODE_ENV });
  return posthog;
}

// Loaded lazily so it never delays hydration; blocked or failed downloads just turn tracking off.
const client = key && typeof window !== "undefined" ? start(key).catch(() => undefined) : undefined;

/** Reports backend failures that callers catch; uncaught errors are captured automatically. */
export function trackServerError(error: unknown, status: number | undefined, request: string) {
  // fetch throws TypeError when the backend is unreachable. In a browser that is mostly the shopper's own connection.
  const unreachable = typeof window === "undefined" && error instanceof TypeError;
  if (!unreachable && (!status || status < 500)) return;
  const properties = { status, request: requestPath(request) };
  if (typeof window === "undefined") {
    void import("./error-tracker.server").then(({ trackError }) => trackError(error, properties));
    return;
  }
  void client?.then((posthog) => posthog?.captureException(error, properties));
}
