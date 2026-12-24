"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { strapiApiOrigin } from "../clients/strapi.server";

export type AlertFormState = { status: "idle" } | { status: "done" } | { status: "error"; code: "invalid" | "rate" | "failed" };

const input = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  listKey: z.string().regex(/^[a-z0-9-]{1,40}$/),
  scopeKind: z.enum(["none", "collection", "product"]),
  scopeId: z.string().regex(/^[A-Za-z0-9_]{1,64}$/).optional(),
  locale: z.enum(["en", "ar"]),
  // Honeypot: hidden from people, filled by naive bots.
  website: z.literal(""),
});

// shortcut: per-process memory, resets on deploy and is not shared across instances; move to Redis/Adonis when scaled out.
const lastSignupAt = new Map<string, number>();
const MIN_INTERVAL_MS = 15_000;

/** The token only exists where signups are switched on; the form hides itself without it. */
export async function alertsEnabled() {
  return Boolean(process.env.PUBLIC_WEB_STRAPI_ALERTS_TOKEN);
}

export async function subscribeToAlerts(_: AlertFormState, form: FormData): Promise<AlertFormState> {
  const parsed = input.safeParse({
    email: form.get("email"),
    listKey: form.get("listKey"),
    scopeKind: form.get("scopeKind") ?? "none",
    scopeId: form.get("scopeId") || undefined,
    locale: form.get("locale") === "ar" ? "ar" : "en",
    website: form.get("website") ?? "",
  });
  if (!parsed.success) return { status: "error", code: "invalid" };
  const token = process.env.PUBLIC_WEB_STRAPI_ALERTS_TOKEN;
  if (!token) return { status: "error", code: "failed" };

  const visitor = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  if (now - (lastSignupAt.get(visitor) ?? 0) < MIN_INTERVAL_MS) return { status: "error", code: "rate" };
  if (lastSignupAt.size > 10_000) lastSignupAt.clear();
  lastSignupAt.set(visitor, now);

  const { website: _honeypot, ...data } = parsed.data;
  try {
    const response = await fetch(new URL("/api/drop-alerts", strapiApiOrigin), {
      method: "POST",
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ data: { ...data, scopeId: data.scopeKind === "none" ? undefined : data.scopeId } }),
    });
    if (response.status === 400) return { status: "error", code: "invalid" };
    if (!response.ok) throw new Error(`Strapi drop-alert create failed (${response.status})`);
    return { status: "done" };
  } catch (error) {
    lastSignupAt.delete(visitor);
    console.error(error);
    return { status: "error", code: "failed" };
  }
}
