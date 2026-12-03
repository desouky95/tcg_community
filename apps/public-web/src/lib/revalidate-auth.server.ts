import { timingSafeEqual } from "node:crypto";

/** Returns an error response unless the request carries `Authorization: Bearer <PUBLIC_WEB_STRAPI_WEBHOOK_SECRET>`. */
export function rejectUnauthorized(request: Request): Response | null {
  const secret = process.env.PUBLIC_WEB_STRAPI_WEBHOOK_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return new Response(null, { status: 401 });
  }
  return null;
}
