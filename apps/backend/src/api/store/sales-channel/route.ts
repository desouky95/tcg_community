import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http";

// The wishlist plugin needs a sales channel to create a list; the storefront only knows its publishable key.
export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  res.json({ sales_channel_id: req.publishable_key_context.sales_channel_ids[0] ?? null });
}
