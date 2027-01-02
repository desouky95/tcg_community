"use server";
import { z } from "zod";
import { sdk } from "../clients/medusa";
import { customerAuth } from "../commerce/customer-auth.server";

export type ReviewFormState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "error"; code: "signin" | "not_purchased" | "duplicate" | "invalid" | "failed" };

const input = z.object({
  productId: z.string().min(1).max(64),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120),
  content: z.string().trim().min(2).max(2000),
});

const codes: Record<number, Extract<ReviewFormState, { status: "error" }>["code"]> = {
  400: "invalid",
  401: "signin",
  403: "not_purchased",
  422: "duplicate",
};

export async function postProductReview(_: ReviewFormState, form: FormData): Promise<ReviewFormState> {
  const parsed = input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", code: "invalid" };
  const { productId, rating, title, content } = parsed.data;
  try {
    const auth = await customerAuth();
    if (!auth.authorization) return { status: "error", code: "signin" };
    await sdk.client.fetch(`/store/product-reviews/${encodeURIComponent(productId)}`, {
      method: "POST",
      headers: auth,
      body: { rating, content, ...(title && { title }) },
    });
    return { status: "pending" };
  } catch (error) {
    const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
    return { status: "error", code: codes[status] ?? "failed" };
  }
}
