import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http";
import { activePromotionBadges } from "../../../lib/promotion-badges";

/** Live advertised promotions on chosen cards, keyed by variant ID. */
export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  res.json({ badges: Object.fromEntries(await activePromotionBadges(req.scope)) });
}
