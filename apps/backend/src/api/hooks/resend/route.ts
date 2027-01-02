import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Resend, type WebhookEventPayload } from "resend";

import { marketingOptOutWorkflow } from "../../../workflows/marketing-opt-out";

const header = (req: MedusaRequest, name: string) => String(req.headers[name] ?? "");

/** Resend contact events. Any failure answers 5xx, so Resend delivers the event again. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const webhookSecret = process.env.BACKEND_RESEND_WEBHOOK_SECRET;
  const apiKey = process.env.BACKEND_RESEND_API_KEY;
  if (!webhookSecret || !apiKey) return res.status(503).json({ message: "Resend webhook is not configured" });

  let event: WebhookEventPayload;
  try {
    event = new Resend(apiKey).webhooks.verify({
      payload: String(req.rawBody ?? ""),
      headers: { id: header(req, "svix-id"), timestamp: header(req, "svix-timestamp"), signature: header(req, "svix-signature") },
      webhookSecret,
    });
  } catch {
    return res.status(401).json({ message: "Invalid signature" });
  }

  if (event.type === "contact.updated" && event.data.unsubscribed) {
    await marketingOptOutWorkflow(req.scope).run({ input: { email: event.data.email } });
  }
  res.json({ received: true });
}
