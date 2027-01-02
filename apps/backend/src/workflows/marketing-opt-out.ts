import type { ICustomerModuleService } from "@medusajs/framework/types";
import { Modules } from "@medusajs/framework/utils";
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk";

import { MARKETING_FLAG } from "../lib/broadcast";

// Neither step is undone on failure: an opt-out stands, and repeating one is harmless.

/** Turns off the email choice on the Next Pull account, which the next account sync would otherwise copy back to Medusa. */
const optOutAccountStep = createStep("opt-out-account", async (email: string) => {
  const catalogUrl = process.env.BACKEND_VITE_CARD_CATALOG_URL;
  const serviceKey = process.env.BACKEND_NEXT_PULL_SERVICE_KEY;
  if (!catalogUrl || !serviceKey) throw new Error("The account API is not configured");
  // Resolves beside the card catalog: /api/v1/internal/marketing-opt-outs
  const response = await fetch(new URL("marketing-opt-outs", catalogUrl.replace(/\/$/, "")), {
    method: "POST",
    headers: { "content-type": "application/json", "x-next-pull-service-key": serviceKey },
    body: JSON.stringify({ email }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`The account API refused a marketing opt-out (HTTP ${response.status})`);
  return new StepResponse(undefined);
});

const optOutCustomersStep = createStep("opt-out-customers", async (email: string, { container }) => {
  const service = container.resolve<ICustomerModuleService>(Modules.CUSTOMER);
  // $ilike treats _ and % in an address as wildcards, so compare again.
  const matches = await service.listCustomers({ email: { $ilike: email } } as any, { take: null as any });
  for (const customer of matches) {
    if (customer.email?.toLowerCase() !== email.toLowerCase() || customer.metadata?.[MARKETING_FLAG] === false) continue;
    await service.updateCustomers(customer.id, { metadata: { ...customer.metadata, [MARKETING_FLAG]: false } });
  }
  return new StepResponse(undefined);
});

/** Records an unsubscribe on the account first, so a sync in between can't turn marketing back on. */
export const marketingOptOutWorkflow = createWorkflow("marketing-opt-out", function (input: { email: string }) {
  optOutAccountStep(input.email);
  optOutCustomersStep(input.email);
  return new WorkflowResponse(input);
});
