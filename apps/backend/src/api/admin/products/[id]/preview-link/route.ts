import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { productPreviewToken } from "../../../../../lib/product-preview-token";

/** Signed storefront link that shows this product, draft or not, for 15 minutes. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const storefront = process.env.BACKEND_STOREFRONT_URL;
  const { jwtSecret } = req.scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE).projectConfig.http;
  if (!storefront || typeof jwtSecret !== "string" || !jwtSecret) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Set BACKEND_STOREFRONT_URL and BACKEND_JWT_SECRET to preview products.");
  }
  const url = new URL("/api/preview", storefront);
  url.searchParams.set("token", productPreviewToken(jwtSecret, req.params.id));
  res.json({ url: url.toString() });
}
