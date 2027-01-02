import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { BROADCAST_MODULE } from "../../../modules/broadcast";
import type BroadcastModuleService from "../../../modules/broadcast/service";
import { saveBroadcastWorkflow } from "../../../workflows/broadcasts";
import type { BroadcastList, SaveBroadcast } from "./validators";

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { limit, offset } = req.validatedQuery as BroadcastList;
  const [broadcasts, count] = await req.scope.resolve<BroadcastModuleService>(BROADCAST_MODULE)
    .listAndCountBroadcasts({}, { take: limit, skip: offset, order: { created_at: "DESC" } });
  res.json({ broadcasts, count, limit, offset });
}

export async function POST(req: AuthenticatedMedusaRequest<SaveBroadcast>, res: MedusaResponse) {
  const { result } = await saveBroadcastWorkflow(req.scope).run({ input: req.validatedBody });
  res.status(201).json({ broadcast: result });
}
