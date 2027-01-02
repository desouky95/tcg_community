import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { broadcastRecipients } from "../../../../lib/broadcast";
import { BROADCAST_MODULE } from "../../../../modules/broadcast";
import type BroadcastModuleService from "../../../../modules/broadcast/service";
import { deleteBroadcastWorkflow, saveBroadcastWorkflow } from "../../../../workflows/broadcasts";
import type { SaveBroadcast } from "../validators";

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const broadcast = await req.scope.resolve<BroadcastModuleService>(BROADCAST_MODULE).retrieveBroadcast(req.params.id);
  // Before Resend holds the list, show who would get it now rather than who was picked.
  const recipient_count = broadcast.resend_broadcast_id
    ? broadcast.recipient_count
    : (await broadcastRecipients(req.scope, broadcast.customer_ids as unknown as string[])).length;
  res.json({ broadcast: { ...broadcast, recipient_count } });
}

export async function POST(req: AuthenticatedMedusaRequest<SaveBroadcast>, res: MedusaResponse) {
  const { result } = await saveBroadcastWorkflow(req.scope).run({ input: { ...req.validatedBody, id: req.params.id } });
  res.json({ broadcast: result });
}

export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await deleteBroadcastWorkflow(req.scope).run({ input: { id: req.params.id } });
  res.json({ id: req.params.id, object: "broadcast", deleted: true });
}
