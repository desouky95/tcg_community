import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { Button, Container, Text, toast } from "@medusajs/ui";
import { useMutation } from "@tanstack/react-query";
import { sdk } from "../lib/client";

const StoreStorefrontCacheWidget = () => {
  const refresh = useMutation({
    mutationFn: () => sdk.client.fetch("/admin/storefront-cache", { method: "POST" }),
    onSuccess: () => toast.success("Storefront cache cleared"),
    onError: (error) => toast.error(error.message || "Could not clear storefront cache"),
  });

  return (
    <Container className="flex items-center justify-between px-6 py-4">
      <div>
        <Text size="small" leading="compact" weight="plus">Storefront cache</Text>
        <Text size="small" leading="compact" className="text-ui-fg-subtle">
          Show your latest changes on the website now instead of within the hour.
        </Text>
      </div>
      <Button size="small" variant="secondary" isLoading={refresh.isPending} onClick={() => refresh.mutate()}>
        Clear cache
      </Button>
    </Container>
  );
};

export const config = defineWidgetConfig({ zone: "store.details.after" });

export default StoreStorefrontCacheWidget;
