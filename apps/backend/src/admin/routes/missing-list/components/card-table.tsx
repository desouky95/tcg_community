import {
  Checkbox,
  createDataTableColumnHelper,
  DataTable,
  type DataTablePaginationState,
  Input,
  Select,
  Text,
  useDataTable,
} from "@medusajs/ui";
import { useMemo, useRef, useState } from "react";
import type { DraftCard } from "./csv";

type Row = { card: DraftCard; index: number; error: string };
type View = "all" | "errors" | "available";
type Props = {
  cards: DraftCard[];
  errors: string[];
  onChange: (cards: DraftCard[]) => void;
  editableIdentity?: boolean;
  defaultPrice?: string;
};

const PAGE_SIZE = 50;
const helper = createDataTableColumnHelper<Row>();
const errorId = (row: Row) => `card-error-${row.card.key}`;
// Maps cardErrors() messages to the field that caused them.
const FIELD_ERRORS = { number: /required|unique/, name: /required|unique/, price: /price/, quantity: /Quantity/ };
const fieldInvalid = (error: string, key: keyof typeof FIELD_ERRORS) => FIELD_ERRORS[key].test(error);

export function CardTable({
  cards,
  errors,
  onChange,
  editableIdentity = false,
  defaultPrice = "",
}: Props) {
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("all");
  // Rows shown by the "needs attention" view are frozen when it is chosen, so fixing a row doesn't make it vanish mid-edit.
  const [errorKeys, setErrorKeys] = useState<Set<string>>(new Set());
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });
  const latest = useRef({ cards, onChange });
  latest.current = { cards, onChange };

  const invalid = errors.filter(Boolean).length;
  const available = cards.filter((c) => c.active).length;

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return cards
      .map((card, index) => ({ card, index, error: errors[index] ?? "" }))
      .filter(
        ({ card }) =>
          (view !== "errors" || errorKeys.has(card.key)) &&
          (view !== "available" || card.active) &&
          (!term ||
            card.number.toLowerCase().includes(term) ||
            card.name.toLowerCase().includes(term)),
      );
  }, [cards, errors, search, view, errorKeys]);

  const page = rows.slice(
    pagination.pageIndex * pagination.pageSize,
    (pagination.pageIndex + 1) * pagination.pageSize,
  );

  const columns = useMemo(() => {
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
  }, [editableIdentity, defaultPrice]);

  const table = useDataTable({
    data: page,
    columns,
    getRowId: (row) => row.card.key,
    rowCount: rows.length,
    autoResetPageIndex: false,
    search: {
      state: search,
      onSearchChange: (value) => {
        setSearch(value);
        setPagination((p) => ({ ...p, pageIndex: 0 }));
      },
    },
    pagination: { state: pagination, onPaginationChange: setPagination },
  });

  function changeView(next: View) {
    if (next === "errors")
      setErrorKeys(new Set(cards.filter((_, i) => errors[i]).map((c) => c.key)));
    setView(next);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <Text size="small" className="text-ui-fg-subtle" aria-live="polite">
        {cards.length} cards · {available} available in store
        {invalid ? ` · ${invalid} need attention` : " · all valid"}
      </Text>
      <DataTable instance={table}>
        <DataTable.Toolbar className="flex flex-wrap items-center justify-between gap-2 px-0">
          <DataTable.Search placeholder="Search number or name" />
          <Select size="small" value={view} onValueChange={(v) => changeView(v as View)}>
            <Select.Trigger aria-label="Show cards" className="w-full sm:w-56">
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              <Select.Item value="all">All cards</Select.Item>
              <Select.Item value="errors">Need attention ({invalid})</Select.Item>
              <Select.Item value="available">Available in store ({available})</Select.Item>
            </Select.Content>
          </Select>
        </DataTable.Toolbar>
        <DataTable.Table />
        <DataTable.Pagination />
      </DataTable>
      <Text size="small" className="text-ui-fg-muted">
        Available cards are stocked in the store at their quantity; other cards stay at 0.
      </Text>
    </div>
  );
}
