import { defineWidgetConfig } from '@medusajs/admin-sdk';
import type { DetailWidgetProps, HttpTypes } from '@medusajs/framework/types';
import { Checkbox, Container, Text, toast } from '@medusajs/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sdk } from '../lib/client';

// Signed-up shoppers get has_account: true in store/community/customer-link; guests get false.
// Built-in rule pages skip this attribute, so this widget is the only place it is shown or edited.
const ATTRIBUTE = 'customer.has_account';

const PromotionRegisteredOnlyWidget = ({ data }: DetailWidgetProps<HttpTypes.AdminPromotion>) => {
  const queryClient = useQueryClient();
  const promotion = useQuery({
    queryKey: ['promotion-registered-only', data.id],
    queryFn: () => sdk.admin.promotion.retrieve(data.id, { fields: '*rules' }),
  });
  const rule = promotion.data?.promotion.rules?.find((r) => r.attribute === ATTRIBUTE);

  const save = useMutation({
    mutationFn: (on: boolean) => on
      ? sdk.admin.promotion.addRules(data.id, 'rules', { rules: [{ attribute: ATTRIBUTE, operator: 'eq', values: ['true'] }] })
      : sdk.admin.promotion.removeRules(data.id, 'rules', { rule_ids: [rule!.id] }),
    onSuccess: (_, on) => {
      queryClient.invalidateQueries({ queryKey: ['promotion-registered-only', data.id] });
      queryClient.invalidateQueries({ queryKey: ['promotions'] });
      toast.success(on ? 'Limited to registered customers' : 'Open to guests too');
    },
    onError: (error) => toast.error('Customer limit could not be saved', { description: error.message }),
  });

  return <Container className="px-6 py-4">
    {promotion.isError
      ? <Text size="small" role="alert">Customer limit could not be loaded. {promotion.error.message}</Text>
      : <label className="flex items-start gap-3">
        <Checkbox className="mt-0.5" checked={!!rule} disabled={promotion.isLoading || save.isPending} onCheckedChange={(on) => save.mutate(on === true)} />
        <span>
          <Text size="small" leading="compact" weight="plus">Registered customers only</Text>
          <Text size="small" leading="compact" className="mt-1 text-ui-fg-subtle">Guest checkouts can't use this promotion. To reward the first N customers, also set the promotion limit to N and a campaign budget of 1 use per customer ID.</Text>
        </span>
      </label>}
  </Container>;
};

export const config = defineWidgetConfig({ zone: 'promotion.details.after' });
export default PromotionRegisteredOnlyWidget;
