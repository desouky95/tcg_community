import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk";
import { sendNotificationsStep } from "@medusajs/medusa/core-flows";

export const sendOrderEmailWorkflow = createWorkflow(
  "send-next-pull-order-email",
  function (input: Parameters<typeof sendNotificationsStep>[0]) {
    return new WorkflowResponse(sendNotificationsStep(input));
  },
);
