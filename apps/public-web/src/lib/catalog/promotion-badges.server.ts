import "server-only";
import { cacheLife } from "next/cache";
import { sdk } from "../clients/medusa";
import type { PromotionBadge } from "../../components/sale-price";

async function fetchPromotionBadges() {
  "use cache";
  cacheLife("minutes");
  const { badges } = await sdk.client.fetch<{ badges: Record<string, PromotionBadge> }>("/store/promotion-badges");
  return badges;
}

/** Variant ID → live advertised promotion. Empty when the backend is unreachable, so prices still show. */
export async function getPromotionBadges(): Promise<Record<string, PromotionBadge>> {
  try {
    return await fetchPromotionBadges();
  } catch {
    return {};
  }
}
