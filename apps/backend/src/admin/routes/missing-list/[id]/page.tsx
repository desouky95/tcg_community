import { Spinner } from "@medusajs/icons";
import { Button, Container, Heading, Input, Label, Text, toast } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { sdk } from "../../../lib/client";
import { CardTable } from "../components/card-table";
import { cardErrors, downloadCsv, parseUpdateCsv, serializeUpdateCsv, type DraftCard } from "../components/csv";
import { useUnsavedGuard } from "../components/use-unsaved-guard";

type Product = {
  id: string;
  title: string;
  metadata: { catalog_collection_name?: string | null } | null;
  variants: {
    id: string;
    reserved: number;
    metadata: {
      card_number: string;
      card_name: string;
      card_section?: string | null;
      card_type?: string | null;
      price: number;
      quantity: number;
      active: boolean;
    };
  }[];
};

const toDraftCards = (product?: Product): DraftCard[] =>
  product?.variants.map((v) => ({
    key: v.id,
    id: v.id,
    number: v.metadata.card_number,
    name: v.metadata.card_name,
    section: v.metadata.card_section ?? "",
    type: v.metadata.card_type ?? "",
    price: String(v.metadata.price),
    quantity: String(v.metadata.quantity),
    active: v.metadata.active,
    reserved: v.reserved,
    // A card already below its reserved units may stay there; the save route enforces the same rule.
    minQuantity: v.metadata.active ? Math.min(v.reserved, v.metadata.quantity) : v.reserved,
  })) ?? [];

const isChanged = (card: DraftCard, previous?: DraftCard) =>
  !previous ||
  Number(card.price) !== Number(previous.price) ||
  Number(card.quantity) !== Number(previous.quantity) ||
  card.active !== previous.active;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function saveStatus(invalid: number, changed: number) {
  if (invalid) return `Fix ${plural(invalid, "card")} that need attention before saving.`;
  return changed ? `${plural(changed, "unsaved change")}.` : "No unsaved changes.";
}

const ManageMissingListPage = () => {
  const { id } = useParams();
  const product = useQuery({
    queryKey: ["missing-list", id],
    enabled: !!id,
    queryFn: () => sdk.client.fetch<{ product: Product }>(`/admin/missing-lists/${id}`),
  });

  if (product.isLoading)
    return (
      <Container className="flex items-center gap-2 px-6 py-4">
        <Spinner className="animate-spin text-ui-fg-subtle" aria-hidden />
        <Text size="small">Loading cards…</Text>
      </Container>
    );
  if (product.error || !product.data)
    return (
      <Container className="px-6 py-4">
        <Text size="small" role="alert" className="text-ui-fg-error">
          {product.error?.message ?? "Missing list not found"}
        </Text>
      </Container>
    );
  return <CardsManager product={product.data.product} />;
};

function CardsManager({ product }: { product: Product }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<DraftCard[] | null>(null);
  const original = useMemo(() => toDraftCards(product), [product]);
  const byId = useMemo(() => new Map(original.map((c) => [c.id, c])), [original]);
  const cards = draft ?? original;
  const changed = cards.filter((c) => isChanged(c, byId.get(c.id)));
  const errors = cardErrors(cards, "", true);
  const invalid = errors.filter(Boolean).length;
  useUnsavedGuard(changed.length > 0);

  const save = useMutation({
    mutationFn: () =>
      sdk.client.fetch(`/admin/missing-lists/${product.id}`, {
        method: "POST",
        body: {
          cards: changed.map((card) => {
            const previous = byId.get(card.id)!;
            const quantityChanged = Number(card.quantity) !== Number(previous.quantity);
            const activeChanged = card.active !== previous.active;
            return {
              id: card.id,
              ...(Number(card.price) !== Number(previous.price) && { price: Number(card.price) }),
              ...(quantityChanged && { quantity: Number(card.quantity) }),
              ...(activeChanged && { active: card.active }),
              ...((quantityChanged || activeChanged) && { expected_quantity: Number(previous.quantity) }),
            };
          }),
        },
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["missing-list", product.id] });
      setDraft(null);
      toast.success("Cards updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const source = product.metadata?.catalog_collection_name;
  return (
    <Container className="divide-y p-0">
      <div className="flex flex-wrap items-start justify-between gap-3 px-6 py-4">
        <div>
          <Heading level="h1">{product.title}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {source ? `From ${source}. ` : ""}Manage prices, stock and availability for each card.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="small" variant="secondary" asChild>
            <Link to={`/products/${product.id}`}>View product</Link>
          </Button>
          <Button
            size="small"
            variant="secondary"
            onClick={() => downloadCsv(serializeUpdateCsv(original), `${product.title || "missing-list"}-cards.csv`)}
          >
            Download CSV
          </Button>
        </div>
      </div>
      <CsvUpdateSection original={original} onDraft={setDraft} />
      <section aria-labelledby="cards-heading" className="grid gap-3 px-6 py-4">
        <Heading level="h2" id="cards-heading">
          Cards
        </Heading>
        <CardTable cards={cards} errors={errors} onChange={setDraft} />
      </section>
      <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4">
        <Text id="save-status" size="small" className="text-ui-fg-subtle" aria-live="polite">
          {saveStatus(invalid, changed.length)}
        </Text>
        <Button size="small" variant="secondary" disabled={!changed.length || save.isPending} onClick={() => setDraft(null)}>
          Discard
        </Button>
        <Button
          size="small"
          isLoading={save.isPending}
          aria-describedby="save-status"
          disabled={!changed.length || save.isPending || invalid > 0}
          onClick={() => save.mutate()}
        >
          Save changes
        </Button>
      </div>
    </Container>
  );
}

function CsvUpdateSection({ original, onDraft }: { original: DraftCard[]; onDraft: (cards: DraftCard[]) => void }) {
  const [importError, setImportError] = useState("");

  async function importCsv(event: React.ChangeEvent<HTMLInputElement>) {
    setImportError("");
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      onDraft(parseUpdateCsv(await file.text(), original));
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Unable to read CSV");
    } finally {
      input.value = "";
    }
  }

  return (
    <section aria-labelledby="import-heading" className="grid gap-2 px-6 py-4">
      <Heading level="h2" id="import-heading">
        Update from CSV
      </Heading>
      <Label htmlFor="variant-csv" size="small" className="text-ui-fg-subtle">
        Upload an edited copy of the downloaded CSV. Changes appear below for review before saving.
      </Label>
      <Input
        id="variant-csv"
        type="file"
        accept=".csv,text/csv"
        aria-invalid={!!importError}
        aria-describedby={importError ? "variant-csv-error" : undefined}
        className="max-w-sm"
        onChange={importCsv}
      />
      {importError && (
        <Text id="variant-csv-error" size="small" role="alert" className="text-ui-fg-error">
          {importError}
        </Text>
      )}
    </section>
  );
}

export const handle = { breadcrumb: () => "Manage cards" };
export default ManageMissingListPage;
