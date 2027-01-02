import { defineWidgetConfig } from "@medusajs/admin-sdk";
import type { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import { Button, Container, StatusBadge, Text, toast, usePrompt } from "@medusajs/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sdk } from "../lib/client";

const label = (status: string) => status.replace(/_/g, " ");

// Medusa never completes an order by itself, and its dashboard has no action for it.
const OrderCompleteWidget = ({ data: order }: DetailWidgetProps<HttpTypes.AdminOrder>) => {
  const prompt = usePrompt();
  const queryClient = useQueryClient();
  const complete = useMutation({
    mutationFn: () => sdk.admin.order.complete(order.id, {}),
    onSuccess: () => {
      toast.success("Order marked as completed");
      // The dashboard's own key prefix for order queries; returned so the button stays busy until the page refreshes.
      return queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => toast.error(error.message || "Could not complete the order"),
  });

  if (order.status !== "pending" && order.status !== "completed") return null;

  const confirm = async () => {
    const confirmed = await prompt({
      title: `Mark order #${order.display_id} as completed?`,
      description: `Payment: ${label(order.payment_status)}. Fulfillment: ${label(order.fulfillment_status)}. A completed order can't be canceled or set back to pending.`,
      confirmText: "Mark as completed",
      cancelText: "Cancel",
      variant: "confirmation",
    });
    if (confirmed) complete.mutate();
  };

  return (
    <Container className="flex items-center justify-between gap-3 px-6 py-4">
      <Text size="small" leading="compact" weight="plus">Order status</Text>
      {order.status === "completed" ? <StatusBadge color="green">Completed</StatusBadge> : (
        <Button size="small" variant="secondary" disabled={complete.isPending} isLoading={complete.isPending} onClick={confirm}>
          Mark as completed
        </Button>
      )}
    </Container>
  );
};

export const config = defineWidgetConfig({ zone: "order.details" });

export default OrderCompleteWidget;
