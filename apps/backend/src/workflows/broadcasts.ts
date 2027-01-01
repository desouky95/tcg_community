import type { ILockingModule, MedusaContainer } from "@medusajs/framework/types";
import { MedusaError, Modules } from "@medusajs/framework/utils";
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk";
import { emitEventStep, sendNotificationsStep } from "@medusajs/medusa/core-flows";

import type { BroadcastContent, SaveBroadcast } from "../api/admin/broadcasts/validators";
import { broadcastRecipients, renderBroadcastContent } from "../lib/broadcast";
import { createResendBroadcast, type ResendConfig, resendBroadcastConfig, sendResendBroadcast } from "../lib/resend-broadcast";
import { BROADCAST_MODULE } from "../modules/broadcast";
import type BroadcastModuleService from "../modules/broadcast/service";

export const BROADCAST_SEND_REQUESTED = "broadcast.send_requested";
// A restart can drop the send event, so a send that went quiet this long can be retried.
const STUCK_AFTER_MS = 60 * 60 * 1000;

const saveBroadcastStep = createStep(
  "save-broadcast",
  async ({ id, ...data }: SaveBroadcast & { id?: string }, { container }) => {
    const service = container.resolve<BroadcastModuleService>(BROADCAST_MODULE);
    if (!id) {
      const created = await service.createBroadcasts(data as any);
      return new StepResponse(created, { id: created.id, previous: undefined as Record<string, unknown> | undefined });
    }
    const existing = await service.retrieveBroadcast(id);
    // Once Resend holds the broadcast, its content there is what a retry sends.
    if (!["draft", "failed"].includes(existing.status) || existing.resend_broadcast_id) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This broadcast can no longer be edited.");
    }
    const updated = await service.updateBroadcasts({ id, ...data, status: "draft", error: null } as any);
    return new StepResponse(updated, {
      id,
      previous: { content: existing.content, customer_ids: existing.customer_ids, status: existing.status, error: existing.error },
    });
  },
  async (saved, { container }) => {
    if (!saved) return;
    const service = container.resolve<BroadcastModuleService>(BROADCAST_MODULE);
    if (saved.previous) await service.updateBroadcasts({ id: saved.id, ...saved.previous } as any);
    else await service.deleteBroadcasts(saved.id);
  },
);

const deleteBroadcastStep = createStep(
  "delete-broadcast",
  async (id: string, { container }) => {
    const service = container.resolve<BroadcastModuleService>(BROADCAST_MODULE);
    const { status, resend_broadcast_id } = await service.retrieveBroadcast(id);
    if (!["draft", "failed"].includes(status) || resend_broadcast_id) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Only broadcasts that were never sent can be deleted.");
    }
    await service.softDeleteBroadcasts(id);
    return new StepResponse(id, id);
  },
  async (id, { container }) => {
    if (id) await container.resolve<BroadcastModuleService>(BROADCAST_MODULE).restoreBroadcasts(id);
  },
);

type StoredBroadcast = Awaited<ReturnType<BroadcastModuleService["retrieveBroadcast"]>>;

const recipientsOf = (container: MedusaContainer, { customer_ids }: StoredBroadcast) =>
  broadcastRecipients(container, customer_ids as unknown as string[]);
const renderStored = (container: MedusaContainer, { content }: StoredBroadcast) =>
  renderBroadcastContent(container, content as unknown as BroadcastContent);
const isStuck = ({ status, updated_at }: StoredBroadcast) =>
  status === "sending" && Date.now() - new Date(updated_at).getTime() > STUCK_AFTER_MS;

/** What the admin confirmed must still be what would go out. */
async function assertReadyToSend(container: MedusaContainer, broadcast: StoredBroadcast, confirmed: number) {
  if (!["draft", "failed"].includes(broadcast.status) && !isStuck(broadcast)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This broadcast was already sent or is being sent.");
  }
  if (broadcast.resend_broadcast_id) return;
  const { length } = await recipientsOf(container, broadcast);
  if (length !== confirmed) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, `The recipient list changed: ${length} people would now get this email. Review it and send again.`);
  }
  await renderStored(container, broadcast);
}

const claimBroadcastStep = createStep(
  "claim-broadcast",
  async ({ id, recipient_count }: { id: string; recipient_count: number }, { container }) => {
    if (!resendBroadcastConfig()) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Resend is not configured here, so broadcasts can't be sent. Test emails still work with Mailpit.");
    }
    const service = container.resolve<BroadcastModuleService>(BROADCAST_MODULE);
    const locking = container.resolve<ILockingModule>(Modules.LOCKING);
    const previous = await locking.execute(`broadcast-send:${id}`, async () => {
      const broadcast = await service.retrieveBroadcast(id);
      await assertReadyToSend(container, broadcast, recipient_count);
      await service.updateBroadcasts({ id, status: "sending", error: null, recipient_count });
      return { id, status: broadcast.status === "draft" ? "draft" as const : "failed" as const };
    });
    return new StepResponse(id, previous);
  },
  async (previous, { container }) => {
    if (previous) await container.resolve<BroadcastModuleService>(BROADCAST_MODULE).updateBroadcasts(previous);
  },
);

/** Returns the Resend broadcast, creating and recording it on the first attempt. */
async function ensureResendBroadcast(container: MedusaContainer, broadcast: StoredBroadcast, config: ResendConfig) {
  if (broadcast.resend_broadcast_id) return broadcast.resend_broadcast_id;
  // Read again: someone may have opted out since the admin confirmed.
  const recipients = await recipientsOf(container, broadcast);
  if (!recipients.length) throw new Error("No opted-in recipients are left");
  const content = await renderStored(container, broadcast);
  const resendId = await createResendBroadcast(config, { name: `${content.subject} (${broadcast.id})`, recipients, content });
  await container.resolve<BroadcastModuleService>(BROADCAST_MODULE)
    .updateBroadcasts({ id: broadcast.id, resend_broadcast_id: resendId, recipient_count: recipients.length });
  return resendId;
}

async function deliver(container: MedusaContainer, broadcast: StoredBroadcast) {
  const config = resendBroadcastConfig();
  if (!config) throw new Error("Resend is not configured");
  await sendResendBroadcast(config, await ensureResendBroadcast(container, broadcast, config));
}

const deliverBroadcastStep = createStep("deliver-broadcast", async (id: string, { container }) => {
  const service = container.resolve<BroadcastModuleService>(BROADCAST_MODULE);
  const broadcast = await service.retrieveBroadcast(id);
  if (broadcast.status !== "sending") return new StepResponse(id);
  try {
    await deliver(container, broadcast);
    await service.updateBroadcasts({ id, status: "sent", sent_at: new Date() });
  } catch (error) {
    await service.updateBroadcasts({ id, status: "failed", error: (error as Error).message });
  }
  return new StepResponse(id);
});

const renderTestStep = createStep("render-broadcast-test", async ({ id, email }: { id: string; email: string }, { container }) => {
  const broadcast = await container.resolve<BroadcastModuleService>(BROADCAST_MODULE).retrieveBroadcast(id);
  const content = await renderBroadcastContent(container, broadcast.content as unknown as BroadcastContent, { test: true });
  return new StepResponse([{
    to: email,
    channel: "email",
    template: "broadcast-test",
    content: { ...content, subject: `[TEST] ${content.subject}` },
    resource_id: id,
    resource_type: "broadcast",
  }]);
});

export const saveBroadcastWorkflow = createWorkflow("save-broadcast", function (input: SaveBroadcast & { id?: string }) {
  return new WorkflowResponse(saveBroadcastStep(input));
});

export const deleteBroadcastWorkflow = createWorkflow("delete-broadcast", function (input: { id: string }) {
  return new WorkflowResponse(deleteBroadcastStep(input.id));
});

/** Confirms the list, marks the broadcast as sending and hands delivery to the subscriber. */
export const requestBroadcastSendWorkflow = createWorkflow(
  "request-broadcast-send",
  function (input: { id: string; recipient_count: number }) {
    const id = claimBroadcastStep(input);
    emitEventStep({ eventName: BROADCAST_SEND_REQUESTED, data: transform({ id }, ({ id }) => ({ id })) });
    return new WorkflowResponse(id);
  },
);

export const deliverBroadcastWorkflow = createWorkflow("deliver-broadcast", function (input: { id: string }) {
  return new WorkflowResponse(deliverBroadcastStep(input.id));
});

export const sendBroadcastTestWorkflow = createWorkflow(
  "send-broadcast-test",
  function (input: { id: string; email: string }) {
    return new WorkflowResponse(sendNotificationsStep(renderTestStep(input)));
  },
);
