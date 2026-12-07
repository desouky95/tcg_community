import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http";
import { activePromotionBadges } from "../../../lib/promotion-badges";

/** Live automatic promotions on chosen cards, keyed by variant ID, for storefront sale badges. */
export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  res.json({ badges: Object.fromEntries(await activePromotionBadges(req.scope)) });
}
