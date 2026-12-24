import { defineWidgetConfig } from '@medusajs/admin-sdk';
import type { DetailWidgetProps, HttpTypes } from '@medusajs/framework/types';
import { Container, Heading, Text } from '@medusajs/ui';

const names = new Intl.DisplayNames(['en'], { type: 'region' });

// Set by the Adonis API from the shopper's IP, at most once a day (users.country_code).
const CustomerCountryWidget = ({ data }: DetailWidgetProps<HttpTypes.AdminCustomer>) => {
  const raw = data.metadata?.country_code;
  const code = typeof raw === 'string' && /^[A-Z]{2}$/i.test(raw) ? raw.toUpperCase() : null;
  // Two regional-indicator letters render as the country's flag emoji.
  const flag = code && String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));

  return <Container className="flex items-center justify-between px-6 py-4">
    <Heading level="h2">Country</Heading>
    <Text size="small" leading="compact" className={code ? undefined : 'text-ui-fg-subtle'}>
      {code ? <><span aria-hidden>{flag}</span> {names.of(code) ?? code} ({code})</> : 'Not recorded yet'}
    </Text>
  </Container>;
};

export const config = defineWidgetConfig({ zone: 'customer.details.before' });
export default CustomerCountryWidget;
