import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules, TransactionState } from "@medusajs/framework/utils";
import { completeCartWorkflowId } from "@medusajs/medusa/core-flows";
import { isOrderPlaced } from "../lib/order-placed";

const TEN_MINUTES = 10 * 60 * 1000;

/** Reports orders left by a checkout that stopped before payment (a restart, or a rejection Medusa failed to undo), until staff cancel them. */
export default async function reportStuckCheckouts(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const executions = await container.resolve(Modules.WORKFLOW_ENGINE).listWorkflowExecutions({
      workflow_id: completeCartWorkflowId,
      state: [TransactionState.INVOKING, TransactionState.WAITING_TO_COMPENSATE, TransactionState.COMPENSATING, TransactionState.FAILED],
      created_at: { $lt: new Date(Date.now() - TEN_MINUTES).toISOString() },
    }, { select: ["id", "context"] });
    // The context also holds the customer's address: read only the cart ID and never log the rest.
    const cartIds = executions.flatMap(({ context }) => {
      const id = (context as { data?: { payload?: { id?: string } } } | null)?.data?.payload?.id;
      return id ? [id] : [];
    });
    if (!cartIds.length) return;
    const { data: links } = await query.graph({ entity: "order_cart", fields: ["order_id"], filters: { cart_id: cartIds } });
    if (!links.length) return;
    const { data: orders } = await query.graph({
      entity: "order",
      fields: ["id", "display_id", "status", "total", "payment_collections.payments.id"],
      filters: { id: links.map(({ order_id }) => order_id) },
    });
    for (const order of orders) {
      if (order.status === "canceled" || isOrderPlaced(order)) continue;
      logger.error(`Order #${order.display_id} (${order.id}) was never completed: its checkout stopped before payment. Check for a payment, then cancel it in Admin.`);
    }
  } catch (error) {
    logger.error("Could not check for stuck checkouts", error as Error);
  }
}

export const config = {
  name: "report-stuck-checkouts",
  schedule: "*/10 * * * *",
};
