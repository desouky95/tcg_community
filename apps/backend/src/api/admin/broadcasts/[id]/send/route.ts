import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { requestBroadcastSendWorkflow } from "../../../../../workflows/broadcasts";
import type { SendBroadcast } from "../../validators";

export async function POST(req: AuthenticatedMedusaRequest<SendBroadcast>, res: MedusaResponse) {
  await requestBroadcastSendWorkflow(req.scope).run({
    input: { id: req.params.id, recipient_count: req.validatedBody.recipient_count },
  });
  res.status(202).json({ id: req.params.id, status: "sending" });
}
