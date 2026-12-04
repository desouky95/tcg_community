import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk";
import { sendNotificationsStep } from "@medusajs/medusa/core-flows";

import { ADMIN_PUSH_MODULE } from "../modules/admin-push";
import type AdminPushModuleService from "../modules/admin-push/service";

type DeviceInput = { user_id: string; token: string };
type DeviceSelector = { id?: string[]; token?: string; user_id?: string };

const registerAdminPushDeviceStep = createStep(
  "register-admin-push-device",
  async ({ user_id, token }: DeviceInput, { container }) => {
    const service = container.resolve<AdminPushModuleService>(ADMIN_PUSH_MODULE);
    const [existing] = await service.listAdminPushDevices({ token });
    if (existing) {
      // A browser has one token: the admin signed in there now owns its alerts.
      const device = await service.updateAdminPushDevices({ id: existing.id, user_id });
      return new StepResponse(device, { id: existing.id, user_id: existing.user_id as string | undefined });
    }
    const device = await service.createAdminPushDevices({ user_id, token });
    return new StepResponse(device, { id: device.id, user_id: undefined as string | undefined });
  },
  async (previous, { container }) => {
    if (!previous) return;
    const service = container.resolve<AdminPushModuleService>(ADMIN_PUSH_MODULE);
    if (previous.user_id) await service.updateAdminPushDevices({ id: previous.id, user_id: previous.user_id });
    else await service.deleteAdminPushDevices(previous.id);
  },
);

const deleteAdminPushDevicesStep = createStep(
  "delete-admin-push-devices",
  async (selector: DeviceSelector, { container }) => {
    // An empty selector would match every device.
    if (!selector.id?.length && !selector.token) return new StepResponse([] as string[], [] as string[]);
    const service = container.resolve<AdminPushModuleService>(ADMIN_PUSH_MODULE);
    const ids = (await service.listAdminPushDevices(selector, { select: ["id"] })).map(({ id }) => id);
    if (ids.length) await service.softDeleteAdminPushDevices(ids);
    return new StepResponse(ids, ids);
  },
  async (ids, { container }) => {
    if (ids?.length) await container.resolve<AdminPushModuleService>(ADMIN_PUSH_MODULE).restoreAdminPushDevices(ids);
  },
);

export const registerAdminPushDeviceWorkflow = createWorkflow(
  "register-admin-push-device",
  function (input: DeviceInput) {
    return new WorkflowResponse(registerAdminPushDeviceStep(input));
  },
);

export const deleteAdminPushDevicesWorkflow = createWorkflow(
  "delete-admin-push-devices",
  function (input: DeviceSelector) {
    return new WorkflowResponse(deleteAdminPushDevicesStep(input));
  },
);

export const sendAdminPushWorkflow = createWorkflow(
  "send-admin-push",
  function (input: Parameters<typeof sendNotificationsStep>[0]) {
    return new WorkflowResponse(sendNotificationsStep(input));
  },
);
