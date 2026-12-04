import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { deleteAdminPushDevicesWorkflow, registerAdminPushDeviceWorkflow } from "../../../workflows/admin-push";
import type { PushDevice } from "./validators";

// Firebase web config is public (it ships to every browser that enables alerts).
export async function GET(_req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const raw = process.env.BACKEND_FCM_SERVICE_ACCOUNT && process.env.BACKEND_FCM_WEB_CONFIG;
  res.json({ web_config: raw ? JSON.parse(raw) : null });
}

export async function POST(req: AuthenticatedMedusaRequest<PushDevice>, res: MedusaResponse) {
  await registerAdminPushDeviceWorkflow(req.scope).run({
    input: { user_id: req.auth_context.actor_id, token: req.validatedBody.token },
  });
  res.json({ success: true });
}

export async function DELETE(req: AuthenticatedMedusaRequest<PushDevice>, res: MedusaResponse) {
  await deleteAdminPushDevicesWorkflow(req.scope).run({
    input: { user_id: req.auth_context.actor_id, token: req.validatedBody.token },
  });
  res.json({ success: true });
}
