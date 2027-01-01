import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { renderBroadcastContent } from "../../../lib/broadcast";
import type { BroadcastContent } from "../broadcasts/validators";

export async function POST(req: AuthenticatedMedusaRequest<BroadcastContent>, res: MedusaResponse) {
  const { html } = await renderBroadcastContent(req.scope, req.validatedBody, { test: true });
  res.json({ html });
}
