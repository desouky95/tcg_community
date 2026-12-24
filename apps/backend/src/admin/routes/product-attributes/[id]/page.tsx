import { useState } from 'react';
import { Button, Container, Heading, Input, Label, Table, Text, toast, usePrompt } from '@medusajs/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { sdk } from '../../../lib/client';
import { parseRows } from '../../missing-list/components/csv';

type AttributeValue = { id: string; value: string };
type Attribute = { id: string; handle: string; label: string; values: AttributeValue[] };
type ImportResult = { created: number; skipped: number };

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Please try again.');

const SAMPLE_VALUES: Record<string, string[]> = {
  manufacturer: ['Panini', 'Topps'],
  competition: ['Premier League', 'FIFA World Cup'],
  season: ['2025/26', '2026/27'],
  format: ['Booster pack', 'Box'],
  player: ['Mohamed Salah', 'Bukayo Saka'],
  team: ['Liverpool', 'Arsenal'],
  condition: ['Mint', 'Near mint', 'Excellent', 'Very good', 'Good', 'Poor'],
};

function downloadSample(attribute: Attribute) {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = ['value', ...(SAMPLE_VALUES[attribute.handle] ?? ['Example value']).map(quote)];
  const url = URL.createObjectURL(new Blob([rows.join('\r\n') + '\r\n'], { type: 'text/csv' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: `${attribute.handle}-sample.csv` });
  link.click();
  URL.revokeObjectURL(url);
}

// One column, header `value`; the attribute is the one being viewed.
function parseValuesCsv(text: string): string[] {
  const rows = parseRows(text);
  if (rows[0]?.map((cell) => cell.trim().toLowerCase()).join(',') !== 'value') throw new Error('Expected a single column with header: value');
  const records = rows.slice(1).filter((row) => row.some((cell) => cell.trim()));
  if (!records.length) throw new Error('The file contains no values');
  return records.map((row, index) => {
    const value = row[0].trim();
    if (row.length !== 1) throw new Error(`Row ${index + 2}: expected one column (wrap values containing commas in quotes)`);
    if (value.length > 200) throw new Error(`Row ${index + 2}: value is longer than 200 characters`);
    return value;
  });
}

const ValueRow = ({ value, onChanged }: { value: AttributeValue; onChanged: () => void }) => {
  const prompt = usePrompt();
  const [draft, setDraft] = useState<string | null>(null);
  const rename = useMutation({
    mutationFn: (next: string) => sdk.client.fetch(`/admin/product-attribute-values/${value.id}`, { method: 'POST', body: { value: next } }),
    onSuccess: () => { setDraft(null); onChanged(); toast.success('Value renamed'); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: () => sdk.client.fetch(`/admin/product-attribute-values/${value.id}`, { method: 'DELETE' }),
    onSuccess: () => { onChanged(); toast.success('Value deleted'); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const confirmDelete = async () => {
    const confirmed = await prompt({
      title: `Delete "${value.value}"?`,
      description: 'It is also removed from every product that uses it.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
    });
    if (confirmed) remove.mutate();
  };
  const save = () => { if (draft?.trim()) rename.mutate(draft.trim()); };

  return <Table.Row>
    <Table.Cell>
      {draft === null
        ? value.value
        : <Input size="small" aria-label={`Rename ${value.value}`} value={draft} autoFocus
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') save(); if (event.key === 'Escape') setDraft(null); }} />}
    </Table.Cell>
    <Table.Cell className="text-right">
      <div className="flex justify-end gap-2">
        {draft === null
          ? <>
            <Button size="small" variant="transparent" onClick={() => setDraft(value.value)}>Rename</Button>
            <Button size="small" variant="transparent" isLoading={remove.isPending} onClick={() => void confirmDelete()}>Delete</Button>
          </>
          : <>
            <Button size="small" disabled={!draft.trim()} isLoading={rename.isPending} onClick={save}>Save</Button>
            <Button size="small" variant="secondary" onClick={() => setDraft(null)}>Cancel</Button>
          </>}
      </div>
    </Table.Cell>
  </Table.Row>;
};

const ProductAttributePage = () => {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('');
  const [csvRows, setCsvRows] = useState<string[] | null>(null);
  const [fileName, setFileName] = useState('');

  const attribute = useQuery({
    queryKey: ['product-attributes', id],
    queryFn: () => sdk.client.fetch<{ product_attribute: Attribute }>(`/admin/product-attributes/${id}`),
  });
  // Prefix key also refreshes the attribute cards and the product widget.
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['product-attributes'] });
  const create = useMutation({
    mutationFn: (values: string[]) => sdk.client.fetch<ImportResult>('/admin/product-attributes/values', {
      method: 'POST',
      body: { values: values.map((value) => ({ attribute_id: id, value })) },
    }),
    onSuccess: () => void refresh(),
    onError: (error) => toast.error(errorMessage(error)),
  });

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    create.mutate([value], {
      onSuccess: (result) => { setDraft(''); toast[result.created ? 'success' : 'info'](result.created ? `Added "${value}"` : `"${value}" already exists`); },
    });
  };
  const readCsv = async (file: File | undefined) => {
    setCsvRows(null);
    setFileName(file?.name ?? '');
    if (!file) return;
    try { setCsvRows(parseValuesCsv(await file.text())); }
    catch (error) { toast.error(errorMessage(error)); setFileName(''); }
  };
  const importCsv = () => csvRows && create.mutate(csvRows, {
    onSuccess: (result) => { toast.success(`Created ${result.created}, skipped ${result.skipped}`); setCsvRows(null); setFileName(''); },
  });

  if (attribute.isLoading) return <Text size="small" role="status">Loading attribute…</Text>;
  if (attribute.isError || !attribute.data) return <Container className="px-6 py-4">
    <Link to="/product-attributes" className="text-ui-fg-interactive txt-small">← Product attributes</Link>
    <Text size="small" role="alert" className="mt-2">Attribute could not be loaded. {errorMessage(attribute.error)}</Text>
  </Container>;

  const current = attribute.data.product_attribute;
  const visible = current.values
    .filter((value) => value.value.toLowerCase().includes(filter.trim().toLowerCase()))
    .sort((a, b) => a.value.localeCompare(b.value));

  return <div className="flex flex-col gap-3">
    <Container className="px-6 py-4">
      <Link to="/product-attributes" className="text-ui-fg-interactive txt-small">← Product attributes</Link>
      <Heading level="h1" className="mt-2">{current.label}</Heading>
      <Text size="small" className="mt-1 text-ui-fg-subtle">{current.values.length} {current.values.length === 1 ? 'value' : 'values'}. Values that already exist in any casing are skipped.</Text>
    </Container>

    <Container className="grid gap-6 px-6 py-4 md:grid-cols-2">
      <div>
        <Heading level="h2">Add a value</Heading>
        <div className="mt-2 flex items-center gap-2">
          <Label size="small" htmlFor="new-value" className="sr-only">New {current.label} value</Label>
          <Input id="new-value" size="small" placeholder={`New ${current.label.toLowerCase()}`} value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') add(); }} />
          <Button size="small" disabled={!draft.trim() || create.isPending} isLoading={create.isPending && !csvRows} onClick={add}>Add</Button>
        </div>
      </div>
      <div>
        <Heading level="h2">Import CSV</Heading>
        <Text size="small" className="mt-1 text-ui-fg-subtle">One column with header <code>value</code>.</Text>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Label size="small" htmlFor="values-csv" className="sr-only">CSV file</Label>
          <input id="values-csv" type="file" accept=".csv,text/csv" className="txt-small text-ui-fg-subtle"
            onChange={(event) => { void readCsv(event.target.files?.[0]); event.target.value = ''; }} />
          <Button size="small" variant="secondary" onClick={() => downloadSample(current)}>Download sample</Button>
        </div>
        {csvRows && <div className="mt-2 flex items-center gap-2">
          <Text size="small" role="status">{fileName}: {csvRows.length} rows ready</Text>
          <Button size="small" disabled={create.isPending} isLoading={create.isPending} onClick={importCsv}>Import</Button>
        </div>}
      </div>
    </Container>

    <Container className="p-0">
      <div className="flex items-center justify-between gap-2 px-6 py-4">
        <Heading level="h2">Values</Heading>
        <div>
          <Label size="small" htmlFor="value-filter" className="sr-only">Find a value</Label>
          <Input id="value-filter" size="small" type="search" placeholder="Find a value" value={filter} onChange={(event) => setFilter(event.target.value)} />
        </div>
      </div>
      {visible.length
        ? <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Value</Table.HeaderCell>
              <Table.HeaderCell className="text-right">Actions</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>{visible.map((value) => <ValueRow key={value.id} value={value} onChanged={() => void refresh()} />)}</Table.Body>
        </Table>
        : <Text size="small" className="px-6 pb-4 text-ui-fg-subtle">{filter.trim() ? 'No matching values.' : 'No values yet.'}</Text>}
    </Container>
  </div>;
};

export const handle = { breadcrumb: () => 'Attribute' };
export default ProductAttributePage;
