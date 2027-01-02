import { model } from "@medusajs/framework/utils";

const Broadcast = model.define("broadcast", {
  id: model.id({ prefix: "bcast" }).primaryKey(),
  status: model.enum(["draft", "sending", "sent", "failed"]).default("draft"),
  content: model.json(),
  customer_ids: model.json(),
  recipient_count: model.number().nullable(),
  resend_broadcast_id: model.text().nullable(),
  error: model.text().nullable(),
  sent_at: model.dateTime().nullable(),
});

export default Broadcast;
