import { useEffect, useState } from 'react';
import { Heading, Input, Label, Select, Text } from '@medusajs/ui';
import { useQuery } from '@tanstack/react-query';
import { AttributeField, isEditable, toSelection, type Attribute, type Selection } from './attribute-field';
import { sdk } from './client';

/** The create-product form (react-hook-form). Values go to `additional_data`, checked by `ProductCreateExtras` in the API. */
type CreateForm = {
  getValues: (name: string) => any;
  setValue: (name: string, value: unknown, options?: { shouldDirty?: boolean }) => void;
};
type Stock = { location_id: string; quantity: number };

type SectionProps = { form: CreateForm };

const AttributesSection = ({ form }: SectionProps) => {
  const attributes = useQuery({
    queryKey: ['product-attributes'],
    queryFn: () => sdk.client.fetch<{ product_attributes: Attribute[] }>('/admin/product-attributes'),
  });
  // Tabs unmount this step, so state starts from the form.
  const [selection, setSelection] = useState<Selection>(() => toSelection(form.getValues('additional_data.attributes') ?? []));
  const update = (attributeId: string, list: string[]) => {
    const next = { ...selection, [attributeId]: list };
    setSelection(next);
    const values = Object.entries(next).flatMap(([attribute_id, items]) => items.map((value) => ({ attribute_id, value })));
    form.setValue('additional_data.attributes', values.length ? values : undefined, { shouldDirty: true });
  };
  const add = (attributeId: string, value: string) => {
    const current = selection[attributeId] ?? [];
    if (!current.some((existing) => existing.toLowerCase() === value.toLowerCase())) update(attributeId, [...current, value]);
  };

  return <div className="flex flex-col gap-y-4">
    <div>
      <Heading level="h2">Attributes</Heading>
      <Text size="small" className="text-ui-fg-subtle">Used for storefront filtering. Search existing values or type a new one and press Enter.</Text>
    </div>
    {attributes.isLoading && <Text size="small" role="status">Loading attributes…</Text>}
    {attributes.isError && <Text size="small" role="alert">Attributes could not be loaded. You can add them after creating the product.</Text>}
    {attributes.data && <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {attributes.data.product_attributes.filter(isEditable).map((attribute) =>
        <AttributeField key={attribute.id} attribute={attribute} selected={selection[attribute.id] ?? []}
          onAdd={(value) => add(attribute.id, value)}
          onRemove={(value) => update(attribute.id, (selection[attribute.id] ?? []).filter((existing) => existing !== value))} />)}
    </div>}
  </div>;
};

const StockSection = ({ form }: SectionProps) => {
  const locations = useQuery({
    queryKey: ['product-create-stock-locations'],
    queryFn: () => sdk.admin.stockLocation.list({ limit: 100, fields: 'id,name' }),
  });
  const saved: Stock | undefined = form.getValues('additional_data.stock');
  const [quantity, setQuantity] = useState(saved ? String(saved.quantity) : '');
  const [locationId, setLocationId] = useState(saved?.location_id ?? '');
  const options = locations.data?.stock_locations ?? [];
  const location = locationId || options[0]?.id || '';
  const invalid = quantity.trim() !== '' && !(/^\d+$/.test(quantity.trim()) && Number(quantity) <= 1_000_000);

  useEffect(() => {
    const valid = quantity.trim() !== '' && !invalid && location;
    form.setValue('additional_data.stock', valid ? { location_id: location, quantity: Number(quantity) } : undefined);
  }, [form, invalid, location, quantity]);

  return <div className="flex flex-col gap-y-4">
    <div>
      <Heading level="h2">Opening stock</Heading>
      <Text size="small" className="text-ui-fg-subtle">Stocked quantity for each variant that manages inventory. Leave empty to add stock later.</Text>
    </div>
    {locations.isError && <Text size="small" role="alert">Stock locations could not be loaded. You can add stock after creating the product.</Text>}
    {locations.data && !options.length && <Text size="small">Create a stock location first to set opening stock here.</Text>}
    {options.length > 0 && <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="flex flex-col gap-y-2">
        <Label size="small" htmlFor="product-create-stock-quantity">Quantity</Label>
        <Input id="product-create-stock-quantity" type="number" min={0} max={1_000_000} step={1} inputMode="numeric"
          placeholder="0" value={quantity} aria-invalid={invalid} onChange={(event) => setQuantity(event.target.value)} />
        {invalid && <Text size="small" className="text-ui-fg-error" role="alert">Enter a whole number from 0 to 1,000,000.</Text>}
      </div>
      <div className="flex flex-col gap-y-2">
        <Label size="small" id="product-create-stock-location">Location</Label>
        <Select value={location} onValueChange={setLocationId}>
          <Select.Trigger aria-labelledby="product-create-stock-location"><Select.Value /></Select.Trigger>
          <Select.Content>
            {options.map((item) => <Select.Item key={item.id} value={item.id}>{item.name}</Select.Item>)}
          </Select.Content>
        </Select>
      </div>
    </div>}
  </div>;
};

/** Attributes and opening stock in the create-product Organize step; the patched dashboard renders it. */
const ProductCreateExtras = ({ form }: SectionProps) =>
  <div className="flex flex-col gap-y-8">
    <AttributesSection form={form} />
    <StockSection form={form} />
  </div>;

(globalThis as { __tcgProductCreateExtras?: typeof ProductCreateExtras }).__tcgProductCreateExtras = ProductCreateExtras;
