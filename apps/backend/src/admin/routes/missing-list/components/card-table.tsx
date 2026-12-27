import {
  Button,
  Checkbox,
  createDataTableColumnHelper,
  DataTable,
  type DataTablePaginationState,
  type DataTableRowSelectionState,
  Input,
  Select,
  Text,
  useDataTable,
} from "@medusajs/ui";
import { useMemo, useRef, useState } from "react";
import type { DraftCard } from "./csv";

type Row = { card: DraftCard; index: number; error: string };
type View = "all" | "errors" | "available" | "included";
type Props = {
  cards: DraftCard[];
  errors: string[];
  onChange: (cards: DraftCard[]) => void;
  editableIdentity?: boolean;
  selectable?: boolean;
  defaultPrice?: string;
};

const PAGE_SIZE = 50;
const ALL = "__all"; // Select items can't use an empty value
const distinct = (values: (string | undefined)[]) =>
  [...new Set(values.map((v) => v?.trim()).filter((v): v is string => !!v && v !== "-"))].sort((a, b) => a.localeCompare(b));
const helper = createDataTableColumnHelper<Row>();
const errorId = (row: Row) => `card-error-${row.card.key}`;
// Maps cardErrors() messages to the field that caused them.
const FIELD_ERRORS = { number: /required|unique/, name: /required|unique/, price: /price/, quantity: /Quantity/ };
const fieldInvalid = (error: string, key: keyof typeof FIELD_ERRORS) => FIELD_ERRORS[key].test(error);

type Filters = { term: string; view: View; errorKeys: Set<string>; section: string; type: string };

function matchesView(card: DraftCard, view: View, errorKeys: Set<string>) {
  const included = card.include !== false;
  if (view === "errors") return errorKeys.has(card.key);
  if (view === "available") return card.active && included;
  if (view === "included") return included;
  return true;
}

function matches(card: DraftCard, f: Filters) {
  return (
    matchesView(card, f.view, f.errorKeys) &&
    (f.section === ALL || card.section?.trim() === f.section) &&
    (f.type === ALL || card.type?.trim() === f.type) &&
    (!f.term || card.number.toLowerCase().includes(f.term) || card.name.toLowerCase().includes(f.term))
  );
}

function buildColumns({ latest, editableIdentity, selectable, showGroup, showReserved, defaultPrice }: {
  latest: React.MutableRefObject<{ cards: DraftCard[]; onChange: (cards: DraftCard[]) => void }>;
  editableIdentity: boolean;
  selectable: boolean;
  showGroup: boolean;
  showReserved: boolean;
  defaultPrice: string;
}) {
  const update = (index: number, patch: Partial<DraftCard>) => {
    const { cards, onChange } = latest.current;
    onChange(cards.map((card, i) => (i === index ? { ...card, ...patch } : card)));
  };
  const field = (row: Row, key: "number" | "name" | "price" | "quantity", label: string, extra: object = {}) => (
    <Input
      size="small"
      aria-label={`${label} for card ${row.index + 1}`}
      aria-invalid={fieldInvalid(row.error, key)}
      aria-describedby={fieldInvalid(row.error, key) ? errorId(row) : undefined}
      value={row.card[key]}
      onChange={(e) => update(row.index, { [key]: e.target.value })}
      {...extra}
    />
  );
  return [
    helper.select(),
    ...(selectable
      ? [
          helper.display({
            id: "include",
            header: "Include",
            cell: ({ row }) => (
              <Checkbox
                aria-label={`Include card ${row.original.card.number} in the product`}
                checked={row.original.card.include !== false}
                onCheckedChange={(v) => update(row.original.index, { include: v === true })}
              />
            ),
          }),
        ]
      : []),
    helper.display({
      id: "number",
      header: "Number",
      cell: ({ row }) =>
        editableIdentity ? field(row.original, "number", "Number") : (
          <Text size="small" className="tabular-nums">{row.original.card.number}</Text>
        ),
    }),
    helper.display({
      id: "name",
      header: "Name",
      cell: ({ row }) =>
        editableIdentity ? field(row.original, "name", "Name") : (
          <Text size="small" className="max-w-[28ch] truncate" title={row.original.card.name}>
            {row.original.card.name}
          </Text>
        ),
    }),
    ...(showGroup
      ? [
          helper.display({
            id: "group",
            header: "Section · Type",
            cell: ({ row }) => (
              <Text size="small" className="max-w-[20ch] truncate text-ui-fg-subtle">
                {[row.original.card.section, row.original.card.type].filter((v) => v?.trim()).join(" · ") || "—"}
              </Text>
            ),
          }),
        ]
      : []),
    helper.display({
      id: "price",
      header: "Price (EGP)",
      cell: ({ row }) =>
        field(row.original, "price", "Price", {
          type: "number",
          min: "0.01",
          step: "0.01",
          inputMode: "decimal",
          placeholder: defaultPrice || undefined,
          className: "w-28",
        }),
    }),
    helper.display({
      id: "quantity",
      header: "Quantity",
      cell: ({ row }) =>
        field(row.original, "quantity", "Quantity", {
          type: "number",
          min: "0",
          step: "1",
          inputMode: "numeric",
          className: "w-24",
        }),
    }),
    ...(showReserved
      ? [
          helper.display({
            id: "reserved",
            header: "Reserved",
            cell: ({ row }) => (
              <Text size="small" className="tabular-nums" title="Held by placed orders not yet fulfilled">
                {row.original.card.reserved ?? 0}
              </Text>
            ),
          }),
        ]
      : []),
    helper.display({
      id: "available",
      header: "Available",
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Available in store for card ${row.original.index + 1}`}
          checked={row.original.card.active}
          onCheckedChange={(v) => update(row.original.index, { active: v === true })}
        />
      ),
    }),
    helper.display({
      id: "issue",
      header: "Issue",
      cell: ({ row }) =>
        row.original.error ? (
          <Text id={errorId(row.original)} size="small" className="text-ui-fg-error">
            {row.original.error}
          </Text>
        ) : null,
    }),
  ];
}

// Search, view, section/type filters and paging; any filter change returns to the first page.
function useCardFilters(cards: DraftCard[], errors: string[]) {
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("all");
  const [section, setSection] = useState(ALL);
  const [type, setType] = useState(ALL);
  const sections = useMemo(() => distinct(cards.map((c) => c.section)), [cards]);
  const types = useMemo(() => distinct(cards.map((c) => c.type)), [cards]);
  // Rows shown by the "needs attention" view are frozen when it is chosen, so fixing a row doesn't make it vanish mid-edit.
  const [errorKeys, setErrorKeys] = useState<Set<string>>(new Set());
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return cards
      .map((card, index) => ({ card, index, error: errors[index] ?? "" }))
      .filter(({ card }) => matches(card, { term, view, errorKeys, section, type }));
  }, [cards, errors, search, view, errorKeys, section, type]);

  const page = rows.slice(
    pagination.pageIndex * pagination.pageSize,
    (pagination.pageIndex + 1) * pagination.pageSize,
  );
  function resetPageAfter<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value);
      setPagination((p) => ({ ...p, pageIndex: 0 }));
    };
  }

  function changeView(next: View) {
    if (next === "errors")
      setErrorKeys(new Set(cards.filter((_, i) => errors[i]).map((c) => c.key)));
    setView(next);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }
  const filters = { search, view, section, type, sections, types, pagination, setPagination };
  return { ...filters, rows, page, changeView, setSearch: resetPageAfter(setSearch), setSection: resetPageAfter(setSection), setType: resetPageAfter(setType) };
}

export function CardTable({
  cards,
  errors,
  onChange,
  editableIdentity = false,
  selectable = false,
  defaultPrice = "",
}: Props) {
  const [selection, setSelection] = useState<DataTableRowSelectionState>({});
  const { search, setSearch, view, changeView, section, setSection, type, setType, sections, types, pagination, setPagination, rows, page } =
    useCardFilters(cards, errors);
  const latest = useRef({ cards, onChange });
  latest.current = { cards, onChange };

  const invalid = errors.filter(Boolean).length;
  const available = cards.filter((c) => c.active && c.include !== false).length;
  const included = cards.filter((c) => c.include !== false).length;


  const showGroup = sections.length > 0 || types.length > 0;
  const showReserved = cards.some((c) => c.reserved !== undefined);
  const columns = useMemo(
    () => buildColumns({ latest, editableIdentity, selectable, showGroup, showReserved, defaultPrice }),
    [editableIdentity, selectable, showGroup, showReserved, defaultPrice],
  );

  const table = useDataTable({
    data: page,
    columns,
    getRowId: (row) => row.card.key,
    rowCount: rows.length,
    autoResetPageIndex: false,
    rowSelection: { state: selection, onRowSelectionChange: setSelection },
    search: {
      state: search,
      onSearchChange: setSearch,
    },
    pagination: { state: pagination, onPaginationChange: setPagination },
  });

  // Bulk edits hit the selected cards, or every card matching the current search and view when none are selected.
  const selected = cards.filter((c) => selection[c.key]);
  const targets = new Set(selected.length ? selected.map((c) => c.key) : rows.map((r) => r.card.key));
  const applyBulk = (patch: Partial<DraftCard>) => onChange(cards.map((c) => (targets.has(c.key) ? { ...c, ...patch } : c)));


  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <Text size="small" className="text-ui-fg-subtle" aria-live="polite">
        {summary({ total: cards.length, included: selectable ? included : null, available, invalid })}
      </Text>
      <DataTable instance={table}>
        <DataTable.Toolbar className="flex flex-wrap items-center justify-between gap-2 px-0">
          <DataTable.Search placeholder="Search number or name" />
          <ViewFilter view={view} onChange={changeView} invalid={invalid} available={available} included={selectable ? included : null} />
          <ValueFilter label="Section" all="All sections" values={sections} value={section} onChange={setSection} />
          <ValueFilter label="Type" all="All types" values={types} value={type} onChange={setType} />
        </DataTable.Toolbar>
        <BulkEdit
          selectedCount={selected.length}
          shownCount={rows.length}
          selectable={selectable}
          onApply={applyBulk}
          onClear={() => setSelection({})}
        />
        <DataTable.Table />
        <DataTable.Pagination />
      </DataTable>
      <Text size="small" className="text-ui-fg-muted">
        Available cards are stocked in the store at their quantity; other cards stay at 0.
        {showReserved && " Reserved units belong to placed orders not yet fulfilled; the store sells quantity minus reserved. To go below them, fulfill or cancel those orders first."}
      </Text>
    </div>
  );
}

function ViewFilter({ view, onChange, invalid, available, included }: {
  view: View;
  onChange: (view: View) => void;
  invalid: number;
  available: number;
  included: number | null;
}) {
  return (
    <Select size="small" value={view} onValueChange={(v) => onChange(v as View)}>
      <Select.Trigger aria-label="Show cards" className="w-full sm:w-56">
        <Select.Value />
      </Select.Trigger>
      <Select.Content>
        <Select.Item value="all">All cards</Select.Item>
        <Select.Item value="errors">Need attention ({invalid})</Select.Item>
        <Select.Item value="available">Available in store ({available})</Select.Item>
        {included !== null && <Select.Item value="included">Included ({included})</Select.Item>}
      </Select.Content>
    </Select>
  );
}

function summary({ total, included, available, invalid }: { total: number; included: number | null; available: number; invalid: number }) {
  return [
    `${total} cards`,
    included !== null && `${included} included`,
    `${available} available in store`,
    invalid ? `${invalid} need attention` : "all valid",
  ].filter(Boolean).join(" · ");
}

function BulkEdit({ selectedCount, shownCount, selectable, onApply, onClear }: {
  selectedCount: number;
  shownCount: number;
  selectable: boolean;
  onApply: (patch: Partial<DraftCard>) => void;
  onClear: () => void;
}) {
  const label = selectedCount ? `${selectedCount} selected` : `all ${shownCount} shown`;
  const disabled = !(selectedCount || shownCount);
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  return (
    <div role="group" aria-label="Bulk edit" className="flex flex-wrap items-center gap-2 rounded-md bg-ui-bg-subtle px-3 py-2">
      <Text size="small" weight="plus" leading="compact">
        Bulk edit {label}
      </Text>
      <Input size="small" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Price" aria-label="Bulk price" className="w-28" value={price} onChange={(e) => setPrice(e.target.value)} />
      <Button size="small" variant="secondary" disabled={disabled || !price.trim()} onClick={() => onApply({ price: price.trim() })}>
        Set price
      </Button>
      <Input size="small" type="number" min="0" step="1" inputMode="numeric" placeholder="Quantity" aria-label="Bulk quantity" className="w-24" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      <Button size="small" variant="secondary" disabled={disabled || !quantity.trim()} onClick={() => onApply({ quantity: quantity.trim() })}>
        Set quantity
      </Button>
      <Button size="small" variant="secondary" disabled={disabled} onClick={() => onApply({ active: true })}>
        Make available
      </Button>
      <Button size="small" variant="secondary" disabled={disabled} onClick={() => onApply({ active: false })}>
        Make unavailable
      </Button>
      {selectable && (
        <>
          <Button size="small" variant="secondary" disabled={disabled} onClick={() => onApply({ include: true })}>
            Include
          </Button>
          <Button size="small" variant="secondary" disabled={disabled} onClick={() => onApply({ include: false })}>
            Exclude
          </Button>
        </>
      )}
      {selectedCount > 0 && (
        <Button size="small" variant="transparent" onClick={onClear}>
          Clear selection
        </Button>
      )}
    </div>
  );
}

function ValueFilter({ label, all, values, value, onChange }: {
  label: string;
  all: string;
  values: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  if (!values.length) return null;
  return (
    <Select size="small" value={value} onValueChange={onChange}>
      <Select.Trigger aria-label={`Filter by ${label.toLowerCase()}`} className="w-full sm:w-48">
        <Select.Value />
      </Select.Trigger>
      <Select.Content>
        <Select.Item value={ALL}>{all}</Select.Item>
        {values.map((v) => (
          <Select.Item key={v} value={v}>
            {v}
          </Select.Item>
        ))}
      </Select.Content>
    </Select>
  );
}
