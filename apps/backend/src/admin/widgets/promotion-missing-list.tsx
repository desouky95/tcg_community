import { useMemo, useState } from 'react';
import { defineWidgetConfig } from '@medusajs/admin-sdk';
import type { DetailWidgetProps, HttpTypes } from '@medusajs/framework/types';
import { Badge, Button, Checkbox, Container, FocusModal, Input, Select, Text, toast, usePrompt } from '@medusajs/ui';
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { sdk } from '../lib/client';

// Built-in promotion rule pages ignore this attribute, so this widget is the only place it is shown or edited.
const ATTRIBUTE = 'items.variant_id';
const ALL = '__all';
type RuleType = 'target-rules' | 'buy-rules';
type Rule = HttpTypes.AdminPromotionRule;
type Card = { id: string; title: string; metadata?: Record<string, any> | null };
type ListCard = Card & { listId: string; listTitle: string; category: string };
type MissingList = { id: string; title: string; status: string };

const variantRule = (rules?: Rule[] | null) => rules?.find((rule) => rule.attribute === ATTRIBUTE);
const ruleIds = (rule?: Rule) => (rule?.values ?? []).map((value) => String(value.value));

async function loadCards(ids: string[]) {
  const cards: ListCard[] = [];
  // Chunked so a big rule does not overflow the query string.
  for (let i = 0; i < ids.length; i += 100) {
    const { variants } = await sdk.admin.productVariant.list({ id: ids.slice(i, i + 100), limit: 100, fields: 'id,title,metadata,product.id,product.title,product.categories.name' });
    cards.push(...variants.map((v) => ({ id: v.id, title: v.title ?? '', metadata: v.metadata, listId: v.product?.id ?? '', listTitle: v.product?.title ?? 'Unknown product', category: v.product?.categories?.map((c) => c.name).join(', ') ?? '' })));
  }
  return cards;
}

const PromotionMissingListWidget = ({ data }: DetailWidgetProps<HttpTypes.AdminPromotion>) => {
  const promotion = useQuery({
    queryKey: ['promotion-missing-list', data.id],
    queryFn: () => sdk.admin.promotion.retrieve(data.id, { fields: '+status,*application_method,*application_method.target_rules,*application_method.buy_rules' }),
  });
  const current = promotion.data?.promotion ?? data;
  const method = current.application_method;

  if (promotion.isLoading) return <Container className="px-6 py-4"><Text size="small" role="status">Loading missing-list targeting…</Text></Container>;
  if (promotion.isError) return <Container className="px-6 py-4"><Text size="small" role="alert">Missing-list targeting could not be loaded. {promotion.error.message}</Text></Container>;

  return <Container className="divide-y p-0">
    <div className="px-6 py-4">
      <Text size="small" leading="compact" weight="plus">Card targeting</Text>
      <Text size="small" leading="compact" className="mt-1 text-ui-fg-subtle">Limit this promotion to chosen cards (variants) from missing lists or any product. These rules are not shown in the built-in rule sections.</Text>
    </div>
    {method?.target_type !== 'items'
      ? <Text size="small" className="px-6 py-4 text-ui-fg-subtle">Card targeting applies only to promotions that discount items. This promotion targets {method?.target_type === 'shipping_methods' ? 'shipping' : 'the order'}.</Text>
      : <>
        {current.status === 'active' && !method.target_rules?.length && <Text size="small" role="alert" className="px-6 py-4 text-ui-fg-error">This active promotion has no target rules, so it discounts every item. Choose cards below or set it to draft first.</Text>}
        {current.type === 'buyget' && <BuyGetCheck promotionId={data.id} method={method} />}
        <RuleSection promotionId={data.id} ruleType="target-rules" label="Discounted cards" empty="No card limit. Other target rules still apply." rule={variantRule(method.target_rules)} />
        {current.type === 'buyget' && <RuleSection promotionId={data.id} ruleType="buy-rules" label="Cards to buy" empty="No card limit on what the customer must buy." rule={variantRule(method.buy_rules)} />}
      </>}
  </Container>;
};

function RuleSection({ promotionId, ruleType, label, empty, rule }: { promotionId: string; ruleType: RuleType; label: string; empty: string; rule?: Rule }) {
  const queryClient = useQueryClient();
  const prompt = usePrompt();
  const [open, setOpen] = useState(false);
  const ids = useMemo(() => ruleIds(rule), [rule]);
  const cards = useQuery({ queryKey: ['promotion-missing-list-cards', promotionId, ruleType, ids], queryFn: () => loadCards(ids), enabled: ids.length > 0 });

  const save = useMutation({
    mutationFn: (selected: string[]) => saveRule(promotionId, ruleType, rule, selected),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promotion-missing-list', promotionId] });
      queryClient.invalidateQueries({ queryKey: ['promotions'] });
      toast.success(`${label} updated`);
      setOpen(false);
    },
    onError: (error) => toast.error(`${label} could not be saved`, { description: error.message }),
  });

  const remove = async () => {
    if (await prompt({ title: `Remove ${label.toLowerCase()}?`, description: 'The promotion will no longer be limited to these cards.', confirmText: 'Remove', cancelText: 'Cancel' })) save.mutate([]);
  };

  return <div className="px-6 py-4">
    <div className="flex items-center justify-between gap-2">
      <Text size="small" leading="compact" weight="plus">{label}{ids.length > 0 && <Badge size="2xsmall" className="ml-2">{ids.length}</Badge>}</Text>
      <div className="flex gap-2">
        {rule && <Button size="small" variant="secondary" disabled={save.isPending} onClick={remove}>Remove</Button>}
        <Button size="small" variant="secondary" disabled={save.isPending} onClick={() => setOpen(true)}>{rule ? 'Edit cards' : 'Choose cards'}</Button>
      </div>
    </div>
    {!ids.length && <Text size="small" leading="compact" className="mt-2 text-ui-fg-subtle">{empty}</Text>}
    <SelectedCards query={cards} total={ids.length} />
    {open && <CardPicker label={label} initial={cards.data?.map((card) => card.id) ?? ids} pending={save.isPending} onClose={() => setOpen(false)} onSave={(selected) => save.mutate(selected)} />}
  </div>;
}

type Method = NonNullable<HttpTypes.AdminPromotion['application_method']>;

/** Medusa skips Buy X Get Y with no buy rules and caps free units at max_quantity (default 1). */
function BuyGetCheck({ promotionId, method }: { promotionId: string; method: Method }) {
  const queryClient = useQueryClient();
  const target = variantRule(method.target_rules);
  const noBuyRules = !method.buy_rules?.length;
  const getQty = Number(method.apply_to_quantity ?? 0);
  const lowMax = getQty > 0 && Number(method.max_quantity ?? 1) < getQty;
  const fix = useMutation({
    mutationFn: async () => {
      if (noBuyRules && target) await saveRule(promotionId, 'buy-rules', undefined, ruleIds(target));
      if (lowMax) await sdk.admin.promotion.update(promotionId, { application_method: { max_quantity: getQty } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promotion-missing-list', promotionId] });
      queryClient.invalidateQueries({ queryKey: ['promotions'] });
      toast.success('Buy X Get Y setup fixed');
    },
    onError: (error) => toast.error('Buy X Get Y setup could not be fixed', { description: error.message }),
  });
  if (!noBuyRules && !lowMax) return null;

  return <div className="flex flex-col gap-2 px-6 py-4">
    {noBuyRules && <Text size="small" role="alert" className="text-ui-fg-error">This Buy X Get Y has no cards to buy, so it never applies at checkout. Shoppers still see its badge.</Text>}
    {lowMax && <Text size="small" role="alert" className="text-ui-fg-error">Max quantity is {method.max_quantity ?? 1}, so at most that many of the {getQty} free cards are discounted.</Text>}
    {(lowMax || target) && <Button size="small" variant="secondary" className="self-start" isLoading={fix.isPending} onClick={() => fix.mutate()}>
      {[noBuyRules && target && 'Use discounted cards as cards to buy', lowMax && `Set max quantity to ${getQty}`].filter(Boolean).join(' and ')}
    </Button>}
  </div>;
}

async function saveRule(promotionId: string, ruleType: RuleType, rule: Rule | undefined, selected: string[]) {
  const next = { attribute: ATTRIBUTE, operator: 'in' as const, values: selected };
  if (!selected.length) { if (rule) await sdk.admin.promotion.removeRules(promotionId, ruleType, { rule_ids: [rule.id] }); }
  else if (rule) await sdk.admin.promotion.updateRules(promotionId, ruleType, { rules: [{ id: rule.id, ...next }] });
  else await sdk.admin.promotion.addRules(promotionId, ruleType, { rules: [next] });
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function SelectedCards({ query, total }: { query: UseQueryResult<ListCard[]>; total: number }) {
  const groups = useMemo(() => {
    const byList = new Map<string, ListCard[]>();
    query.data?.forEach((card) => { const key = card.category ? `${card.listTitle} · ${card.category}` : card.listTitle; byList.set(key, [...(byList.get(key) ?? []), card]); });
    return [...byList];
  }, [query.data]);
  if (query.isLoading) return <Text size="small" className="mt-2" role="status">Loading cards…</Text>;
  if (query.isError) return <Text size="small" className="mt-2" role="alert">Cards could not be loaded. {query.error.message}</Text>;
  const removed = query.data ? total - query.data.length : 0;
  return <>
    <ul className="mt-2 flex flex-col gap-2">
      {groups.map(([title, list]) => <li key={title}>
        <Text size="small" leading="compact" weight="plus">{title} · {plural(list.length, 'card', 'cards')}</Text>
        <Text size="small" leading="compact" className="text-ui-fg-subtle">{list.slice(0, 8).map((card) => card.title).join(', ')}{list.length > 8 && `, +${list.length - 8} more`}</Text>
      </li>)}
    </ul>
    {removed > 0 && <Text size="small" className="mt-2 text-ui-fg-subtle">{plural(removed, 'selected card no longer exists', 'selected cards no longer exist')}; dropped on the next save.</Text>}
  </>;
}

function CardPicker({ label, initial, pending, onClose, onSave }: { label: string; initial: string[]; pending: boolean; onClose: () => void; onSave: (ids: string[]) => void }) {
  const [selected, setSelected] = useState(() => new Set(initial));
  const [source, setSource] = useState<'lists' | 'products'>('lists');
  const [listSearch, setListSearch] = useState('');
  const [listId, setListId] = useState('');

  const lists = useQuery({
    queryKey: ['promotion-missing-lists', listSearch],
    queryFn: () => sdk.client.fetch<{ products: MissingList[] }>('/admin/missing-lists', { query: { q: listSearch || undefined, limit: 100 } }),
  });
  const list = useQuery({
    queryKey: ['promotion-missing-list-detail', listId],
    queryFn: () => sdk.client.fetch<{ product: { variants: Card[] } }>(`/admin/missing-lists/${listId}`),
    enabled: !!listId && source === 'lists',
  });

  const toggle = (ids: string[], on: boolean) => setSelected((prev) => {
    const next = new Set(prev);
    ids.forEach((id) => on ? next.add(id) : next.delete(id));
    return next;
  });

  return <FocusModal open onOpenChange={(value) => !value && onClose()}>
    <FocusModal.Content>
      <FocusModal.Header>
        <FocusModal.Title>{label}</FocusModal.Title>
      </FocusModal.Header>
      <FocusModal.Body className="overflow-y-auto">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-8">
          <Text size="small" className="text-ui-fg-subtle">Pick cards from missing lists or any product. {selected.size} selected in total.</Text>
          <Select size="small" value={source} onValueChange={(value) => setSource(value as typeof source)}>
            <Select.Trigger aria-label="Pick cards from"><Select.Value /></Select.Trigger>
            <Select.Content>
              <Select.Item value="lists">From missing lists</Select.Item>
              <Select.Item value="products">From any product</Select.Item>
            </Select.Content>
          </Select>
          {source === 'products' ? <ProductSource selected={selected} toggle={toggle} /> : <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input size="small" type="search" placeholder="Search missing lists" aria-label="Search missing lists" value={listSearch} onChange={(e) => setListSearch(e.target.value)} />
            <Select size="small" value={listId} onValueChange={setListId}>
              <Select.Trigger aria-label="Missing list"><Select.Value placeholder={lists.isLoading ? 'Loading lists…' : 'Choose a missing list'} /></Select.Trigger>
              <Select.Content>{lists.data?.products.map((l) => <Select.Item key={l.id} value={l.id}>{l.title} ({l.status})</Select.Item>)}</Select.Content>
            </Select>
          </div>
          {lists.isError && <Text size="small" role="alert">Missing lists could not be loaded. {lists.error.message}</Text>}
          {list.isLoading && <Text size="small" role="status">Loading cards…</Text>}
          {list.isError && <Text size="small" role="alert">Cards could not be loaded. {list.error.message}</Text>}
          {list.data && <ListCards key={listId} variants={list.data.product.variants} selected={selected} toggle={toggle} />}
          </>}
        </div>
      </FocusModal.Body>
      <FocusModal.Footer>
        <div className="flex items-center justify-end gap-2">
          <Button size="small" variant="secondary" disabled={pending} onClick={onClose}>Cancel</Button>
          <Button size="small" disabled={pending} isLoading={pending} onClick={() => onSave([...selected])}>Save {plural(selected.size, 'card', 'cards')}</Button>
        </div>
      </FocusModal.Footer>
    </FocusModal.Content>
  </FocusModal>;
}

function ProductSource({ selected, toggle }: { selected: Set<string>; toggle: (ids: string[], on: boolean) => void }) {
  const [categoryId, setCategoryId] = useState(ALL);
  const [search, setSearch] = useState('');
  const [productId, setProductId] = useState('');
  const categories = useQuery({
    queryKey: ['promotion-card-categories'],
    queryFn: () => sdk.admin.productCategory.list({ limit: 500, fields: 'id,name' }),
  });
  const products = useQuery({
    queryKey: ['promotion-card-products', categoryId, search],
    queryFn: () => sdk.admin.product.list({ q: search || undefined, category_id: categoryId === ALL ? undefined : [categoryId], limit: 100, fields: 'id,title,categories.name' }),
  });
  const product = useQuery({
    queryKey: ['promotion-card-product', productId],
    queryFn: () => sdk.admin.product.retrieve(productId, { fields: 'id,variants.id,variants.title,variants.metadata' }),
    enabled: !!productId,
  });

  return <>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      <Select size="small" value={categoryId} onValueChange={(value) => { setCategoryId(value); setProductId(''); }}>
        <Select.Trigger aria-label="Category"><Select.Value placeholder={categories.isLoading ? 'Loading categories…' : 'All categories'} /></Select.Trigger>
        <Select.Content>
          <Select.Item value={ALL}>All categories</Select.Item>
          {categories.data?.product_categories.map((c) => <Select.Item key={c.id} value={c.id}>{c.name}</Select.Item>)}
        </Select.Content>
      </Select>
      <Input size="small" type="search" placeholder="Search products" aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Select size="small" value={productId} onValueChange={setProductId}>
        <Select.Trigger aria-label="Product"><Select.Value placeholder={products.isLoading ? 'Loading products…' : 'Choose a product'} /></Select.Trigger>
        <Select.Content>{products.data?.products.map((p) => {
          const names = p.categories?.map((c) => c.name).join(', ');
          return <Select.Item key={p.id} value={p.id}>{p.title}{names ? ` · ${names}` : ''}</Select.Item>;
        })}</Select.Content>
      </Select>
    </div>
    {categories.isError && <Text size="small" role="alert">Categories could not be loaded. {categories.error.message}</Text>}
    {products.isError && <Text size="small" role="alert">Products could not be loaded. {products.error.message}</Text>}
    {products.data && !products.data.products.length && <Text size="small" className="text-ui-fg-subtle">No products match.</Text>}
    {product.isLoading && <Text size="small" role="status">Loading cards…</Text>}
    {product.isError && <Text size="small" role="alert">Cards could not be loaded. {product.error.message}</Text>}
    {product.data && <ListCards key={productId} variants={(product.data.product.variants ?? []).map((v) => ({ id: v.id, title: v.title ?? '', metadata: v.metadata }))} selected={selected} toggle={toggle} />}
  </>;
}

const FILTERS = [{ key: 'card_section', label: 'Section', all: 'All sections' }, { key: 'card_type', label: 'Type', all: 'All types' }] as const;
type Filters = Record<(typeof FILTERS)[number]['key'], string>;

const matches = (v: Card, term: string, filters: Filters, showInactive: boolean) =>
  (showInactive || v.metadata?.active !== false)
  && FILTERS.every(({ key }) => filters[key] === ALL || v.metadata?.[key] === filters[key])
  && v.title.toLowerCase().includes(term);

function ListCards({ variants, selected, toggle }: { variants: Card[]; selected: Set<string>; toggle: (ids: string[], on: boolean) => void }) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Filters>({ card_section: ALL, card_type: ALL });
  const [showInactive, setShowInactive] = useState(false);
  const shown = useMemo(() => variants.filter((v) => matches(v, search.trim().toLowerCase(), filters, showInactive)), [variants, search, filters, showInactive]);
  const allShown = shown.length > 0 && shown.every((v) => selected.has(v.id));

  return <>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_160px_160px_auto] sm:items-center">
      <Input size="small" type="search" placeholder="Search number or name" aria-label="Search cards" value={search} onChange={(e) => setSearch(e.target.value)} />
      {FILTERS.map((filter) => <MetaFilter key={filter.key} metaKey={filter.key} label={filter.label} all={filter.all} variants={variants} value={filters[filter.key]} onChange={(value) => setFilters((prev) => ({ ...prev, [filter.key]: value }))} />)}
      <label className="flex items-center gap-2"><Checkbox aria-label="Show inactive cards" checked={showInactive} onCheckedChange={(v) => setShowInactive(v === true)} /><Text size="small">Show inactive</Text></label>
    </div>
    <label className="flex items-center gap-2 border-b border-ui-border-base pb-2">
      <Checkbox aria-label="Select all shown cards" checked={allShown} disabled={!shown.length} onCheckedChange={(v) => toggle(shown.map((s) => s.id), v === true)} />
      <Text size="small" weight="plus">Select all shown ({shown.length})</Text>
    </label>
    {!shown.length && <Text size="small" className="text-ui-fg-subtle">No cards match.</Text>}
    <ul className="flex flex-col gap-1">
      {shown.map((v) => <li key={v.id}><CardRow card={v} checked={selected.has(v.id)} onToggle={(on) => toggle([v.id], on)} /></li>)}
    </ul>
  </>;
}

function MetaFilter({ metaKey, label, all, variants, value, onChange }: { metaKey: string; label: string; all: string; variants: Card[]; value: string; onChange: (value: string) => void }) {
  const options = useMemo(() => [...new Set(variants.map((v) => v.metadata?.[metaKey]).filter(Boolean))].sort() as string[], [variants, metaKey]);
  return <Select size="small" value={value} onValueChange={onChange} disabled={!options.length}>
    <Select.Trigger aria-label={label}><Select.Value /></Select.Trigger>
    <Select.Content>
      <Select.Item value={ALL}>{all}</Select.Item>
      {options.map((o) => <Select.Item key={o} value={o}>{o}</Select.Item>)}
    </Select.Content>
  </Select>;
}

function CardRow({ card, checked, onToggle }: { card: Card; checked: boolean; onToggle: (on: boolean) => void }) {
  return <label className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-ui-bg-base-hover">
    <Checkbox aria-label={card.title} checked={checked} onCheckedChange={(on) => onToggle(on === true)} />
    <Text size="small" className="flex-1">{card.title}</Text>
    {card.metadata?.card_section && <Badge size="2xsmall">{card.metadata.card_section}</Badge>}
    {card.metadata?.card_type && <Badge size="2xsmall" color="blue">{card.metadata.card_type}</Badge>}
    {card.metadata?.active === false && <Badge size="2xsmall" color="grey">Inactive</Badge>}
  </label>;
}

export const config = defineWidgetConfig({ zone: 'promotion.details.after' });
export default PromotionMissingListWidget;
