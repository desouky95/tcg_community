import { revalidateTag } from "next/cache";
import { rejectUnauthorized } from "#lib/revalidate-auth.server";

const contentEvents = new Set(["entry.publish", "entry.unpublish", "entry.delete"]);

export async function POST(request: Request) {
  const rejected = rejectUnauthorized(request);
  if (rejected) return rejected;

  const event = request.headers.get("x-strapi-event");
  const revalidated = contentEvents.has(event ?? "");
  if (revalidated) revalidateTag("strapi:storefront-content", { expire: 0 });

  // Echo the outcome so Strapi's delivery log shows whether the cache was expired.
  return Response.json({ event, revalidated });
}
