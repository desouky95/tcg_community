import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

export function POST(_req: MedusaRequest, res: MedusaResponse) {
  return res.status(410).json({ message: "Purchase individual cards through Missing Lists." });
}
