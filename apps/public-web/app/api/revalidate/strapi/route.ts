import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

export async function POST(request: Request) {
  const secret = process.env.PUBLIC_WEB_STRAPI_WEBHOOK_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return new Response(null, { status: 401 });
  }

  const event = request.headers.get("x-strapi-event");
  if (event === "entry.publish" || event === "entry.unpublish" || event === "entry.delete") {
    revalidateTag("strapi:storefront-content", { expire: 0 });
  }

  return new Response(null, { status: 204 });
}
