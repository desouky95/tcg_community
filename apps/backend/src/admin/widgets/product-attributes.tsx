import { useEffect, useState } from 'react';
import { defineWidgetConfig } from '@medusajs/admin-sdk';
import type { DetailWidgetProps, HttpTypes } from '@medusajs/framework/types';
import { Button, Container, Heading, Text } from '@medusajs/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AttributeField, isEditable, toSelection, type Attribute, type Selection } from '../lib/attribute-field';
import { sdk } from '../lib/client';
// Registers the create-product form extras; widget files load when the admin starts.
import '../lib/product-create-extras';

type LinkedValue = { id: string; value: string; attribute_id: string };

const ProductAttributesWidget = ({ data }: DetailWidgetProps<HttpTypes.AdminProduct>) => {
  const queryClient = useQueryClient();
  const linkedKey = ['product-attribute-values', data.id];
  const attributes = useQuery({
    queryKey: ['product-attributes'],
    queryFn: () => sdk.client.fetch<{ product_attributes: Attribute[] }>('/admin/product-attributes'),
  });
  const linked = useQuery({
    queryKey: linkedKey,
    queryFn: () => sdk.client.fetch<{ product_attribute_values: LinkedValue[] }>(`/admin/products/${data.id}/attributes`),
  });
  const [selection, setSelection] = useState<Selection>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (linked.data) setSelection(toSelection(linked.data.product_attribute_values));
  }, [linked.data]);

  const save = useMutation({
    mutationFn: () => sdk.client.fetch<{ product_attribute_values: LinkedValue[] }>(`/admin/products/${data.id}/attributes`, {
      method: 'POST',
      body: { values: Object.entries(selection).flatMap(([attribute_id, values]) => values.map((value) => ({ attribute_id, value }))) },
    }),
    onSuccess: (result) => {
      queryClient.setQueryData(linkedKey, result);
      queryClient.invalidateQueries({ queryKey: ['product-attributes'] });
      setMessage('Attributes saved.');
    },
    onError: (error) => setMessage(error instanceof Error ? error.message : 'Saving failed. Please try again.'),
  });

  const add = (attributeId: string, value: string) => {
    const current = selection[attributeId] ?? [];
    if (!current.some((existing) => existing.toLowerCase() === value.toLowerCase())) {
      setSelection({ ...selection, [attributeId]: [...current, value] });
    }
  };
  const remove = (attributeId: string, value: string) =>
    setSelection({ ...selection, [attributeId]: (selection[attributeId] ?? []).filter((existing) => existing !== value) });

  const failed = attributes.isError || linked.isError;
  return <Container className="px-6 py-4">
    <Heading level="h2">Attributes</Heading>
    <Text size="small" className="mt-1 text-ui-fg-subtle">Used for product filtering. Search existing values or create a new one, then save.</Text>
    {(attributes.isLoading || linked.isLoading) && <Text size="small" className="mt-4" role="status">Loading attributes…</Text>}
    {failed && <Text size="small" className="mt-4" role="alert">Attributes could not be loaded.</Text>}
    {attributes.data && linked.data && <>
      <div className="mt-4 flex flex-col gap-4">
        {attributes.data.product_attributes.filter(isEditable).map((attribute) =>
          <AttributeField key={attribute.id} attribute={attribute} selected={selection[attribute.id] ?? []}
            onAdd={(value) => add(attribute.id, value)} onRemove={(value) => remove(attribute.id, value)} />)}
      </div>
      <Button className="mt-4" size="small" disabled={save.isPending} isLoading={save.isPending} onClick={() => { setMessage(''); save.mutate(); }}>Save attributes</Button>
    </>}
    {message && <Text size="small" className="mt-2" role={save.isError ? 'alert' : 'status'}>{message}</Text>}
  </Container>;
};

export const config = defineWidgetConfig({ zone: 'product.details.side.after' });
export default ProductAttributesWidget;
