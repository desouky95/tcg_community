"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { getStorefrontUser } from "../clients/adonis.server";
import { strapiApiOrigin } from "../clients/strapi.server";
import { reviewAccess } from "./customer-reviews.server";

export type CustomerReviewState =
  | { status: "idle" }
  | { status: "done" }
  | { status: "error"; code: "signin" | "no_order" | "duplicate" | "invalid" | "failed" };

const input = z.object({
  name: z.string().trim().min(1).max(60),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().min(2).max(600),
});

type Review = z.infer<typeof input>;
type ErrorCode = Extract<CustomerReviewState, { status: "error" }>["code"];

const failure = (code: ErrorCode): CustomerReviewState => ({ status: "error", code });
const refusals: Record<number, ErrorCode> = { 400: "invalid", 409: "duplicate" };

/** The signed-in customer's id, or why they cannot review. */
async function reviewer(): Promise<{ id: string } | { refused: ErrorCode }> {
  const [user, access] = await Promise.all([getStorefrontUser((await cookies()).toString()), reviewAccess()]);
  if (!user) return { refused: "signin" };
  return user.blocked || access !== "eligible" ? { refused: "no_order" } : { id: String(user.id) };
}

async function saveReview(review: Review, customerId: string, token: string): Promise<CustomerReviewState> {
  const response = await fetch(new URL("/api/customer-reviews", strapiApiOrigin), {
    method: "POST",
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ data: { ...review, customerId } }),
  });
  if (response.ok) return { status: "done" };
  const refused = refusals[response.status];
  if (!refused) throw new Error(`Strapi customer review create failed (${response.status})`);
  return failure(refused);
}

export async function sendCustomerReview(_: CustomerReviewState, form: FormData): Promise<CustomerReviewState> {
  const parsed = input.safeParse({ name: form.get("name"), rating: form.get("rating"), text: form.get("text") });
  if (!parsed.success) return failure("invalid");
  const token = process.env.PUBLIC_WEB_STRAPI_REVIEWS_TOKEN;
  if (!token) return failure("failed");
  try {
    const customer = await reviewer();
    return "refused" in customer ? failure(customer.refused) : await saveReview(parsed.data, customer.id, token);
  } catch (error) {
    console.error(error);
    return failure("failed");
  }
}
