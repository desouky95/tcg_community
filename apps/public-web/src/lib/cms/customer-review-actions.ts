"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { API_URL, getStorefrontUser } from "../clients/adonis.server";
import { strapiApiOrigin } from "../clients/strapi.server";

export type CustomerReviewState =
  | { status: "idle" }
  | { status: "done" }
  | { status: "error"; code: "signin" | "not_allowed" | "duplicate" | "invalid" | "image" | "failed" };

const input = z.object({
  name: z.string().trim().min(1).max(60),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().min(2).max(600),
  orderId: z.string().min(1).max(64).optional(),
  /** Signed tracking token of a guest's order. */
  token: z.string().max(500).optional(),
  image: z.instanceof(File).optional(),
});

type ErrorCode = Extract<CustomerReviewState, { status: "error" }>["code"];
type Author = { customerId?: string; orderId?: string };

const failure = (code: ErrorCode): CustomerReviewState => ({ status: "error", code });
const refusals: Record<number, ErrorCode> = { 400: "invalid", 409: "duplicate" };

/** The order's ID when this shopper may see it and it was not canceled. The API checks who owns it. */
async function reviewableOrder(orderId: string, token: string | undefined, cookie: string) {
  const id = encodeURIComponent(orderId);
  const path = token ? `/auth/commerce/track/${id}?t=${encodeURIComponent(token)}` : `/account/commerce/orders/${id}`;
  const response = await fetch(`${API_URL.replace(/\/$/, "")}${path}`, { headers: { cookie }, cache: "no-store", redirect: "manual" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Order lookup failed (${response.status})`);
  const { order } = z.object({ order: z.object({ id: z.string(), status: z.string() }) }).parse(await response.json());
  return order.status === "canceled" ? null : order.id;
}

/** Who is reviewing and which order, or why they cannot. */
async function reviewer(orderId?: string, token?: string): Promise<Author | { refused: ErrorCode }> {
  const cookie = (await cookies()).toString();
  const user = await getStorefrontUser(cookie);
  if (!user && !(orderId && token)) return { refused: "signin" };
  if (user?.blocked) return { refused: "not_allowed" };
  const author = { customerId: user ? String(user.id) : undefined };
  if (!orderId) return author;
  const reviewable = await reviewableOrder(orderId, token, cookie);
  return reviewable ? { ...author, orderId: reviewable } : { refused: "not_allowed" };
}

async function saveReview(review: Author & { name: string; rating: number; text: string }, image: File | undefined, apiToken: string) {
  const body = new FormData();
  body.set("data", JSON.stringify(review));
  if (image) body.set("image", image, "review.jpg");
  const response = await fetch(new URL("/api/customer-reviews", strapiApiOrigin), {
    method: "POST",
    cache: "no-store",
    headers: { Authorization: `Bearer ${apiToken}` },
    body,
  });
  if (response.ok) return { status: "done" } as const;
  const refused = refusals[response.status];
  if (!refused) throw new Error(`Strapi customer review create failed (${response.status})`);
  return failure(refused);
}

export async function sendCustomerReview(_: CustomerReviewState, form: FormData): Promise<CustomerReviewState> {
  const parsed = input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failure("invalid");
  const apiToken = process.env.PUBLIC_WEB_STRAPI_REVIEWS_TOKEN;
  if (!apiToken) return failure("failed");
  const { orderId, token, image, ...review } = parsed.data;
  try {
    const author = await reviewer(orderId, token);
    return "refused" in author ? failure(author.refused) : await saveReview({ ...review, ...author }, image, apiToken);
  } catch (error) {
    console.error(error);
    return failure("failed");
  }
}
