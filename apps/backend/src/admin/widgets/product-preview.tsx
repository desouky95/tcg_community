import { useState } from 'react';
import { defineWidgetConfig } from '@medusajs/admin-sdk';
import type { DetailWidgetProps, HttpTypes } from '@medusajs/framework/types';
import { Button, Container, Text } from '@medusajs/ui';
import { sdk } from '../lib/client';

const ProductPreviewWidget = ({ data }: DetailWidgetProps<HttpTypes.AdminProduct>) => {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function open() {
    setError('');
    setPending(true);
    // Opened before the request so the popup blocker treats it as part of the click.
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    try {
      const { url } = await sdk.client.fetch<{ url: string }>(`/admin/products/${data.id}/preview-link`, { method: 'POST' });
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (cause) {
      tab?.close();
      setError(cause instanceof Error ? cause.message : 'Preview failed. Please try again.');
    } finally {
      setPending(false);
    }
  }
  return <Container className="px-6 py-4">
    <Text size="small" leading="compact" weight="plus">Storefront preview</Text>
    <Text size="small" leading="compact" className="mt-2 text-ui-fg-subtle">See this product on the storefront, even as a draft. The link expires after 15 minutes.</Text>
    <Button className="mt-4" size="small" variant="secondary" disabled={pending} isLoading={pending} onClick={open}>Preview on storefront</Button>
    {error && <Text size="small" className="mt-2" role="alert">{error}</Text>}
  </Container>;
};
export const config = defineWidgetConfig({ zone: 'product.details.side.before' });
export default ProductPreviewWidget;
