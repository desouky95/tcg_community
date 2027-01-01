import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";

import { BROADCAST_SEND_REQUESTED, deliverBroadcastWorkflow } from "../workflows/broadcasts";

export default async function broadcastSend({ event, container }: SubscriberArgs<{ id: string }>) {
  await deliverBroadcastWorkflow(container).run({ input: { id: event.data.id } });
}

export const config: SubscriberConfig = {
  event: BROADCAST_SEND_REQUESTED,
  context: { subscriberId: "next-pull-broadcast-send" },
};
