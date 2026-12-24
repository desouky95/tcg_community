import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { MedusaError } from "@medusajs/framework/utils";

// Proxies to the storefront so the revalidate secret never reaches the admin browser.
export async function POST(_req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  // Server-to-server origin; in Docker the public origin is not reachable from this container.
  const url = process.env.BACKEND_STOREFRONT_INTERNAL_URL || process.env.BACKEND_STOREFRONT_URL;
  const secret = process.env.BACKEND_STOREFRONT_REVALIDATE_SECRET;
  if (!url || !secret) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Set BACKEND_STOREFRONT_URL and BACKEND_STOREFRONT_REVALIDATE_SECRET to refresh the storefront.");
  }

  const response = await fetch(new URL("/api/revalidate", url), {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!response.ok) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Storefront refresh failed (${response.status}).`);
  }
  res.json({ revalidated: true });
}
