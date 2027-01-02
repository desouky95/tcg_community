import { defineWidgetConfig } from '@medusajs/admin-sdk';
import type { DetailWidgetProps, HttpTypes } from '@medusajs/framework/types';
import { Container, Heading, Switch, Text, toast } from '@medusajs/ui';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { sdk } from '../lib/client';

type Props = { id: string; initial: boolean };

function GuestSwitch({ id, initial }: Props) {
  const [on, setOn] = useState(initial);
  const save = useMutation({
    mutationFn: async (next: boolean) => {
      const { customer } = await sdk.admin.customer.retrieve(id, { fields: 'id,metadata' });
      return sdk.admin.customer.update(id, { metadata: { ...customer.metadata, marketing_email: next } });
    },
    onSuccess: (_, next) => setOn(next),
    onError: (error) => toast.error('Marketing choice could not be saved', { description: error.message }),
  });
  return <Switch aria-label="Marketing email" checked={on} disabled={save.isPending} onCheckedChange={(next) => save.mutate(next)} />;
}

const AccountChoice = ({ initial }: Props) => (
  <Text size="small" leading="compact" weight="plus">{initial ? 'Subscribed' : 'Unsubscribed'}</Text>
);

// Linked accounts choose for themselves; the next account sync would overwrite an admin's change.
const views = {
  account: { hint: 'The customer changes this in their account preferences.', Choice: AccountChoice },
  guest: { hint: 'Turn off if this guest asks to stop marketing email.', Choice: GuestSwitch },
};

// Reads the same flag as the broadcast recipient list (MARKETING_FLAG in src/lib/broadcast.ts).
const CustomerMarketingWidget = ({ data: { id, metadata } }: DetailWidgetProps<HttpTypes.AdminCustomer>) => {
  const { hint, Choice } = views[metadata?.next_pull_user_id ? 'account' : 'guest'];
  return <Container className="flex items-center justify-between gap-4 px-6 py-4">
    <div>
      <Heading level="h2">Marketing email</Heading>
      <Text size="small" leading="compact" className="mt-1 text-ui-fg-subtle">{hint}</Text>
    </div>
    <Choice id={id} initial={metadata?.marketing_email !== false} />
  </Container>;
};

export const config = defineWidgetConfig({ zone: 'customer.details.before' });
export default CustomerMarketingWidget;
