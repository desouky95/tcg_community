import { revalidateTag } from "next/cache";
import { rejectUnauthorized } from "#lib/revalidate-auth.server";
import { tagsForEvent } from "#lib/catalog/medusa-cache-tags";

// Medusa's revalidate-storefront subscriber posts `{ event }` for catalog changes.
export async function POST(request: Request) {
  const rejected = rejectUnauthorized(request);
  if (rejected) return rejected;

  const body: unknown = await request.json().catch(() => null);
  const event = body && typeof body === "object" && "event" in body && typeof body.event === "string" ? body.event : "";
  const tags = tagsForEvent(event);
  // expire: 0 so the next visitor waits for fresh data instead of seeing the old copy once.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });

  return Response.json({ event, tags });
}
