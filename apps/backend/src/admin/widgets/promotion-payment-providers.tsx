import { defineWidgetConfig } from '@medusajs/admin-sdk';
import type { DetailWidgetProps, HttpTypes } from '@medusajs/framework/types';
import { Checkbox, Container, Text, toast } from '@medusajs/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sdk } from '../lib/client';
import { knownProviders, providerLabel } from '../routes/payment-settings/provider-label';

// Read by apps/backend/src/lib/cart-payment-providers.ts; empty or missing allows every provider.
const KEY = 'allowed_payment_providers';

const PromotionPaymentProvidersWidget = ({ data }: DetailWidgetProps<HttpTypes.AdminPromotion>) => {
  const queryClient = useQueryClient();
  const promotion = useQuery({
    queryKey: ['promotion-payment-providers', data.id],
    queryFn: () => sdk.admin.promotion.retrieve(data.id, { fields: 'id,metadata' }),
  });
  const metadata = promotion.data?.promotion.metadata ?? {};
  const allowed = Array.isArray(metadata[KEY]) ? (metadata[KEY] as string[]) : [];

  const save = useMutation({
    // Sends the whole metadata object so other keys are kept.
    mutationFn: (next: string[]) => sdk.admin.promotion.update(data.id, { metadata: { ...metadata, [KEY]: next } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promotion-payment-providers', data.id] });
      toast.success('Payment limit saved');
    },
    onError: (error) => toast.error('Payment limit could not be saved', { description: error.message }),
  });

  return <Container className="px-6 py-4">
    {promotion.isError
      ? <Text size="small" role="alert">Payment limit could not be loaded. {promotion.error.message}</Text>
      : <fieldset>
        <legend><Text size="small" leading="compact" weight="plus">Payment methods</Text></legend>
        <Text size="small" leading="compact" className="mt-1 text-ui-fg-subtle">Tick methods to allow only them with this code. Leave all unticked to allow every method. A code that would leave a cart with no method doesn't apply.</Text>
        <div className="mt-3 flex flex-wrap gap-4">
          {knownProviders.map((id) => <label key={id} className="flex items-center gap-2">
            <Checkbox
              checked={allowed.includes(id)}
              disabled={promotion.isLoading || save.isPending}
              onCheckedChange={(on) => save.mutate(on === true ? [...allowed, id] : allowed.filter((item) => item !== id))}
            />
            <Text size="small">{providerLabel(id)}</Text>
          </label>)}
        </div>
      </fieldset>}
  </Container>;
};

export const config = defineWidgetConfig({ zone: 'promotion.details.after' });
export default PromotionPaymentProvidersWidget;
