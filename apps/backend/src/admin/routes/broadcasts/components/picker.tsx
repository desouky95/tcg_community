import {
  Button, type DataTableColumnDef, DataTable, type DataTablePaginationState, type DataTableRowSelectionState, FocusModal, Text, toast, useDataTable,
} from "@medusajs/ui";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

const PAGE_SIZE = 20;
type Page<T> = { rows: T[]; count: number };
type Load<T> = (query: { q?: string; limit: number; offset: number }) => Promise<Page<T>>;
type Selection = { state: DataTableRowSelectionState; set: (next: DataTableRowSelectionState) => void };

const selectionOf = (ids: string[]): DataTableRowSelectionState => Object.fromEntries(ids.map((id) => [id, true]));
const emptyPage = { rows: [], count: 0 };

function usePage<T extends { id: string }>(queryKey: string, load: Load<T>) {
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<DataTablePaginationState>({ pageIndex: 0, pageSize: PAGE_SIZE });
  const q = search || undefined;
  const { data = emptyPage, error, isLoading } = useQuery<Page<T>>({
    queryKey: [queryKey, search, pagination.pageIndex],
    placeholderData: keepPreviousData,
    queryFn: () => load({ q, limit: PAGE_SIZE, offset: pagination.pageIndex * PAGE_SIZE }),
  });
  const onSearchChange = (value: string) => {
    setSearch(value);
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  };
  return {
    data, error, isLoading,
    loadAll: (limit: number) => load({ q, limit, offset: 0 }),
    search: { state: search, debounce: 300, onSearchChange },
    pagination: { state: pagination, onPaginationChange: setPagination },
  };
}

function SelectAll<T extends { id: string }>({ count, max, load, selection }: { count: number; max: number; load: () => Promise<Page<T>>; selection: Selection }) {
  const all = useMutation({
    mutationFn: load,
    onSuccess: ({ rows }) => selection.set({ ...selection.state, ...selectionOf(rows.map(({ id }) => id)) }),
    onError: (error) => toast.error(error.message),
  });
  return <Button size="small" variant="secondary" disabled={!count} isLoading={all.isPending} onClick={() => all.mutate()}>{count > max ? `Select first ${max} of ${count}` : `Select all ${count}`}</Button>;
}

function PickerTable<T extends { id: string }>({ queryKey, columns, load, max, allowAll, empty, selection }: {
  queryKey: string; columns: DataTableColumnDef<T, any>[]; load: Load<T>; max: number; allowAll?: boolean; empty: string; selection: Selection;
}) {
  const { data, error, isLoading, loadAll, search, pagination } = usePage(queryKey, load);
  const table = useDataTable({
    data: data.rows, columns, getRowId: (row) => row.id, rowCount: data.count, isLoading, search, pagination,
    rowSelection: { state: selection.state, onRowSelectionChange: selection.set },
  });
  if (error) return <Text size="small" role="alert" className="px-6 py-4 text-ui-fg-error">{error.message}</Text>;
  return (
    <DataTable instance={table}>
      <DataTable.Toolbar className="flex items-center justify-between gap-2">
        <DataTable.Search placeholder="Search" />
        <div className="flex gap-2">
          {allowAll && <SelectAll count={data.count} max={max} load={() => loadAll(max)} selection={selection} />}
          <Button size="small" variant="secondary" onClick={() => selection.set({})}>Clear</Button>
        </div>
      </DataTable.Toolbar>
      <DataTable.Table
        emptyState={{
          empty: { heading: "Nothing to select", description: empty },
          filtered: { heading: "No matches", description: "Try another search." },
        }}
      />
      <DataTable.Pagination />
    </DataTable>
  );
}

/** Searchable, paginated multi-select. Keeps selections across pages and searches. */
export function Picker<T extends { id: string }>({ title, selected, onSave, onClose, ...table }: {
  title: string;
  queryKey: string;
  columns: DataTableColumnDef<T, any>[];
  load: Load<T>;
  selected: string[];
  max: number;
  allowAll?: boolean;
  empty: string;
  onSave: (ids: string[]) => void;
  onClose: () => void;
}) {
  const [state, set] = useState(() => selectionOf(selected));
  const ids = Object.keys(state).filter((id) => state[id]);
  const tooMany = ids.length > table.max;
  const save = () => {
    onSave(ids);
    onClose();
  };
  return (
    <FocusModal open onOpenChange={onClose}>
      <FocusModal.Content>
        <FocusModal.Header>
          <FocusModal.Title>{title}</FocusModal.Title>
        </FocusModal.Header>
        <FocusModal.Body className="overflow-auto">
          <PickerTable {...table} selection={{ state, set }} />
        </FocusModal.Body>
        <FocusModal.Footer>
          {tooMany && <Text size="small" role="alert" className="text-ui-fg-error">Select {table.max} or fewer.</Text>}
          <Button size="small" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button size="small" disabled={tooMany} onClick={save}>Use {ids.length} selected</Button>
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  );
}
