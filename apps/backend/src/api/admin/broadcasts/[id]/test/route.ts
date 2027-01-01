import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { sendBroadcastTestWorkflow } from "../../../../../workflows/broadcasts";
import type { TestBroadcast } from "../../validators";

export async function POST(req: AuthenticatedMedusaRequest<TestBroadcast>, res: MedusaResponse) {
  await sendBroadcastTestWorkflow(req.scope).run({ input: { id: req.params.id, email: req.validatedBody.email } });
  res.json({ success: true });
}
