import "server-only";
import { sdk } from "../clients/medusa";
import { customerAuth, type CustomerAuth } from "../commerce/customer-auth.server";

type ProductReviews = {
  average: number;
  count: number;
  /** Whether the signed-in customer can review; null without a customer token. */
  viewer: "eligible" | "pending" | "reviewed" | "not_purchased" | null;
  reviews: { id: string; rating: number; title: string | null; content: string | null; created_at: string; author: string | null }[];
};

/** Approved reviews. `guest` is false when the shopper is signed in or their session could not be checked. */
export async function getProductReviews(productId: string) {
  const auth = await customerAuth().catch((): CustomerAuth | null => null);
  const data = await sdk.client.fetch<ProductReviews>(`/store/product-reviews/${encodeURIComponent(productId)}`, {
    headers: auth ?? {},
    cache: "no-store",
  });
  return { ...data, guest: auth !== null && !auth.authorization };
}
