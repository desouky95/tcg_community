import { useEffect, useState } from 'react';
import { defineWidgetConfig } from '@medusajs/admin-sdk';
import type { DetailWidgetProps, HttpTypes } from '@medusajs/framework/types';
import { Badge, Button, Container, Heading, Input, Label, Text } from '@medusajs/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sdk } from '../lib/client';

type Attribute = { id: string; handle: string; label: string; values: { id: string; value: string }[] };
type LinkedValue = { id: string; value: string; attribute_id: string };
type Selection = Record<string, string[]>;

const MAX_OPTIONS = 8;

const toSelection = (rows: LinkedValue[]) =>
  rows.reduce<Selection>((acc, row) => ({ ...acc, [row.attribute_id]: [...(acc[row.attribute_id] ?? []), row.value] }), {});

/** Search existing lookup values as you type; Enter on no match creates a new one. */
const AttributeField = ({ attribute, selected, onAdd, onRemove }: {
  attribute: Attribute;
  selected: string[];
  onAdd: (value: string) => void;
  onRemove: (value: string) => void;
}) => {
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputId = `product-attribute-${attribute.handle}`;
  const listId = `${inputId}-options`;

  const term = draft.trim().toLowerCase();
  const taken = new Set(selected.map((value) => value.toLowerCase()));
  const matches = attribute.values
    .map((value) => value.value)
    .filter((value) => !taken.has(value.toLowerCase()) && value.toLowerCase().includes(term))
    .sort((a, b) => Number(!a.toLowerCase().startsWith(term)) - Number(!b.toLowerCase().startsWith(term)) || a.localeCompare(b))
    .slice(0, MAX_OPTIONS);
  const exists = attribute.values.some((value) => value.value.toLowerCase() === term);
  const options = [
    ...matches.map((value) => ({ value, label: value })),
    ...(term && !exists && !taken.has(term) ? [{ value: draft.trim(), label: `Create "${draft.trim()}"` }] : []),
  ];
  const expanded = open && options.length > 0;

  const choose = (value: string) => {
    onAdd(value);
    setDraft('');
    setActive(0);
  };

  return <div>
    <Label size="small" htmlFor={inputId}>{attribute.label}</Label>
    {selected.length > 0 && <div className="mt-1 flex flex-wrap gap-1">
      {selected.map((value) =>
        <Badge key={value} size="2xsmall">
          {value}
          <button type="button" className="ml-1" aria-label={`Remove ${value}`} onClick={() => onRemove(value)}>×</button>
        </Badge>)}
    </div>}
    <div className="relative mt-1">
      <Input
        id={inputId}
        size="small"
        role="combobox"
        autoComplete="off"
        placeholder={`Search ${attribute.label.toLowerCase()}`}
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded ? `${listId}-${active}` : undefined}
        value={draft}
        onChange={(event) => { setDraft(event.target.value); setActive(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); setActive((index) => Math.min(index + 1, options.length - 1)); }
          else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
          else if (event.key === 'Enter') { event.preventDefault(); if (expanded && options[active]) choose(options[active].value); }
          else if (event.key === 'Escape') setOpen(false);
        }}
      />
      {expanded && <ul id={listId} role="listbox" aria-label={`${attribute.label} values`}
        className="bg-ui-bg-component shadow-elevation-flyout absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg p-1">
        {options.map((option, index) =>
          <li key={option.label} id={`${listId}-${index}`} role="option" aria-selected={index === active}
            className={`txt-small cursor-pointer rounded-md px-2 py-1.5 ${index === active ? 'bg-ui-bg-component-hover' : ''}`}
            // mousedown keeps focus in the input so blur doesn't close the list first.
            onMouseDown={(event) => { event.preventDefault(); choose(option.value); }}
            onMouseEnter={() => setActive(index)}>
            {option.label}
          </li>)}
      </ul>}
    </div>
  </div>;
};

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
        {attributes.data.product_attributes.map((attribute) =>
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
