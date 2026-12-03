import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : null;
// Only https links reach the storefront, so a bad value can never become a javascript: href.
const link = (value: unknown) => {
  const url = text(value);
  return url && URL.canParse(url) && new URL(url).protocol === "https:" ? url : null;
};
const networks = ["facebook", "instagram", "tiktok", "youtube", "x"] as const;

// Admins edit these in the Customer support & social widget on Settings > Store.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({ entity: "store", fields: ["metadata"] });
  const metadata = (data[0]?.metadata ?? {}) as Record<string, unknown>;

  res.json({
    phone: text(metadata.support_phone),
    email: text(metadata.support_email),
    social: Object.fromEntries(networks.map((network) => [network, link(metadata[`social_${network}`])])),
  });
}
