import { Spinner } from "@medusajs/icons";
import { Button, Container, Heading, Input, Label, Select, Text, toast } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sdk } from "../../../lib/client";
import { CardTable } from "./card-table";
import { CollectionPicker, type Collection } from "./collection-picker";
import { cardErrors, downloadCsv, parseCollectionCsv, parseCsv, serializeCollectionCsv, type DraftCard } from "./csv";
import { useUnsavedGuard } from "./use-unsaved-guard";

type CatalogCard = { id: string; number: string; name: string; section?: string | null; rarity?: string | null };
type Source = "external" | "csv";

const TEMPLATE = "number,name,section,type,price,quantity\n1,Example card,,,10.00,1\n";

async function fetchCollectionCards(id: string): Promise<DraftCard[]> {
  const all: CatalogCard[] = [];
  let current = 1;
  let total = Infinity;
  while (all.length < total) {
    const result = await sdk.client.fetch<{ cards: CatalogCard[]; total: number }>(
      `/admin/card-catalog/collections/${encodeURIComponent(id)}?page=${current}&limit=100`,
    );
    if (!result.cards.length) break;
    all.push(...result.cards);
    total = result.total;
    current++;
  }
  if (all.length !== total) throw new Error("Could not load every card in the collection");
  return all.map((c) => ({ id: c.id, number: c.number, name: c.name, section: c.section ?? "", type: c.rarity ?? "", key: c.id, price: "", quantity: "0", active: false, include: true }));
}

function blockersFor(form: { title: string; location: string; shippingProfile: string; cards: DraftCard[]; invalid: number; external: boolean }) {
  const { title, location, shippingProfile, cards, invalid, external } = form;
  return [
    !title.trim() && "enter a product title",
    !location && "choose a stock location",
    !shippingProfile && "choose a shipping profile",
    !cards.length && (external ? "choose a collection" : "upload a CSV file"),
    cards.length > 0 && !cards.some((c) => c.include !== false) && "include at least one card",
    invalid > 0 && `fix ${invalid} card${invalid === 1 ? "" : "s"} that need attention`,
  ].filter(Boolean) as string[];
}

function useCollectionCards(setCards: (cards: DraftCard[]) => void) {
  const [collection, setCollection] = useState<Collection | null>(null);
  const loadCards = useMutation({
    mutationFn: fetchCollectionCards,
    onSuccess: setCards,
    onError: (e) => {
      setCollection(null);
      toast.error(e.message);
    },
  });
  return { collection, setCollection, loadCards };
}

export function CreateForm({ source }: { source: Source }) {
  const external = source === "external";
  const navigate = useNavigate();
  const client = useQueryClient();
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [shippingProfile, setShippingProfile] = useState("");
  const [defaultPrice, setDefaultPrice] = useState("");
  const [cards, setCards] = useState<DraftCard[]>([]);
  const { collection, setCollection, loadCards } = useCollectionCards(setCards);
  const allow = useUnsavedGuard(cards.length > 0 || !!title.trim());

  const errors = cardErrors(cards, defaultPrice, external);
  const blockers = blockersFor({ title, location, shippingProfile, cards, invalid: errors.filter(Boolean).length, external });

  const create = useMutation({
    mutationFn: () =>
      sdk.client.fetch<{ product: { id: string } }>("/admin/missing-lists", {
        method: "POST",
        body: {
          title: title.trim(),
          location_id: location,
          shipping_profile_id: shippingProfile,
          ...(collection ? { collection_id: collection.id } : {}),
          cards: cards.filter((c) => c.include !== false).map((c) => ({
            ...(c.id ? { id: c.id } : {}),
            number: c.number,
            name: c.name,
            price: Number(c.price.trim() || defaultPrice),
            quantity: Number(c.quantity),
            active: c.active,
          })),
        },
      }),
    onSuccess: async (result) => {
      await client.invalidateQueries({ queryKey: ["missing-lists"] });
      toast.success("Draft product created");
      allow();
      navigate(`/missing-list/${result.product.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Container className="divide-y p-0">
      <FormHeader external={external} />
      {external ? (
        <CollectionSource
          collection={collection}
          cards={cards}
          onCards={setCards}
          loading={loadCards.isPending}
          onSelect={(c) => {
            setCollection(c);
            setCards([]);
            loadCards.mutate(c.id);
          }}
        />
      ) : (
        <CsvSource onCards={setCards} />
      )}
      <DetailsSection
        external={external}
        title={title}
        onTitle={setTitle}
        location={location}
        onLocation={setLocation}
        shippingProfile={shippingProfile}
        onShippingProfile={setShippingProfile}
        defaultPrice={defaultPrice}
        onDefaultPrice={setDefaultPrice}
      />
      <section aria-labelledby="cards-heading" className="grid gap-3 px-6 py-4">
        <Heading level="h2" id="cards-heading">
          Cards
        </Heading>
        {cards.length ? (
          <CardTable cards={cards} errors={errors} onChange={setCards} editableIdentity={!external} selectable={external} defaultPrice={defaultPrice} />
        ) : (
          <Text size="small" className="text-ui-fg-subtle">
            {external ? "Choose a collection to list its cards here." : "Upload a CSV file to list its cards here."}
          </Text>
        )}
      </section>
      <CreateFooter blockers={blockers} pending={create.isPending} onCreate={() => create.mutate()} />
    </Container>
  );
}

function FormHeader({ external }: { external: boolean }) {
  return (
    <div className="px-6 py-4">
      <Heading level="h1">{external ? "Create from collection" : "Import CSV"}</Heading>
      <Text size="small" className="text-ui-fg-subtle">
        {external
          ? "Load a card collection, pick the cards to sell, set prices and stock (here or by CSV), then save it as a draft product."
          : "Upload a card list, review prices and stock, then save it as a draft product."}
      </Text>
    </div>
  );
}

function CollectionSource(props: {
  collection: Collection | null;
  cards: DraftCard[];
  onCards: (cards: DraftCard[]) => void;
  loading: boolean;
  onSelect: (collection: Collection) => void;
}) {
  const { collection, cards, onCards, loading, onSelect } = props;
  const [fileError, setFileError] = useState("");

  async function readCsv(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setFileError("");
    if (!file) return;
    try {
      onCards(parseCollectionCsv(await file.text(), cards));
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Unable to read file");
    } finally {
      input.value = "";
    }
  }

  return (
    <section aria-labelledby="source-heading" className="grid gap-3 px-6 py-4">
      <Heading level="h2" id="source-heading">
        Collection
      </Heading>
      <div className="flex flex-wrap items-center gap-3">
        <CollectionPicker disabled={loading} onSelect={onSelect} />
        {loading ? (
          <Text size="small" className="flex items-center gap-2 text-ui-fg-subtle">
            <Spinner className="animate-spin text-ui-fg-subtle" aria-hidden /> Loading cards from {collection?.name}…
          </Text>
        ) : collection ? (
          <Text size="small" weight="plus">
            {collection.name}
            {collection.year ? ` (${collection.year})` : ""} · {cards.length} cards
          </Text>
        ) : (
          <Text size="small" className="text-ui-fg-subtle">
            No collection chosen yet.
          </Text>
        )}
      </div>
      {cards.length > 0 && !loading && (
        <div className="grid gap-2">
          <Text size="small" className="text-ui-fg-subtle">
            Download the collection as CSV, edit include, price, quantity and active, then upload it back. Cards
            missing from the file are left out; card identity columns are not imported.
          </Text>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="small"
              variant="secondary"
              onClick={() => downloadCsv(serializeCollectionCsv(cards), `${collection?.name || "collection"}-missing-list.csv`)}
            >
              Download CSV
            </Button>
            <Input
              type="file"
              accept=".csv,text/csv"
              aria-label="Collection CSV file"
              aria-invalid={!!fileError}
              aria-describedby={fileError ? "collection-csv-error" : undefined}
              className="max-w-sm"
              onChange={readCsv}
            />
          </div>
          {fileError && (
            <Text id="collection-csv-error" size="small" role="alert" className="text-ui-fg-error">
              {fileError}
            </Text>
          )}
        </div>
      )}
    </section>
  );
}

function CsvSource({ onCards }: { onCards: (cards: DraftCard[]) => void }) {
  const [fileError, setFileError] = useState("");

  async function readCsv(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setFileError("");
    onCards([]);
    if (!file) return;
    try {
      onCards(parseCsv(await file.text()));
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Unable to read file");
    } finally {
      input.value = ""; // allow re-selecting the same file after fixing it
    }
  }

  return (
    <section aria-labelledby="source-heading" className="grid gap-3 px-6 py-4">
      <Heading level="h2" id="source-heading">
        CSV file
      </Heading>
      <Text size="small" className="text-ui-fg-subtle">
        Columns: number, name, price, quantity. Section and type are optional and are not imported. Header names
        are not case-sensitive.
      </Text>
      <div className="flex flex-wrap items-center gap-3">
        <Input
          id="csv"
          type="file"
          accept=".csv,text/csv"
          aria-label="CSV file"
          aria-invalid={!!fileError}
          aria-describedby={fileError ? "csv-error" : undefined}
          className="max-w-sm"
          onChange={readCsv}
        />
        <Button size="small" variant="secondary" onClick={() => downloadCsv(TEMPLATE, "missing-list-template.csv")}>
          Download template
        </Button>
      </div>
      {fileError && (
        <Text id="csv-error" size="small" role="alert" className="text-ui-fg-error">
          {fileError}
        </Text>
      )}
    </section>
  );
}

function DetailsSection(props: {
  external: boolean;
  title: string;
  onTitle: (value: string) => void;
  location: string;
  onLocation: (value: string) => void;
  shippingProfile: string;
  onShippingProfile: (value: string) => void;
  defaultPrice: string;
  onDefaultPrice: (value: string) => void;
}) {
  const { external, title, onTitle, location, onLocation, shippingProfile, onShippingProfile, defaultPrice, onDefaultPrice } = props;
  return (
    <section aria-labelledby="details-heading" className="grid gap-3 px-6 py-4">
      <Heading level="h2" id="details-heading">
        Product details
      </Heading>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="grid gap-1.5">
          <Label htmlFor="title" size="small" weight="plus">
            Product title
          </Label>
          <Input id="title" size="small" value={title} onChange={(e) => onTitle(e.target.value)} />
        </div>
        <LocationField value={location} onChange={onLocation} />
        <ShippingProfileField value={shippingProfile} onChange={onShippingProfile} />
        {external && (
          <div className="grid gap-1.5">
            <Label htmlFor="default-price" size="small" weight="plus">
              Default price (EGP)
            </Label>
            <Input
              id="default-price"
              size="small"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              aria-describedby="default-price-hint"
              value={defaultPrice}
              onChange={(e) => onDefaultPrice(e.target.value)}
            />
            <Text id="default-price-hint" size="xsmall" className="text-ui-fg-muted">
              Used for any card left without a price.
            </Text>
          </div>
        )}
      </div>
    </section>
  );
}

function LocationField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const locations = useQuery({
    queryKey: ["missing-list-locations"],
    queryFn: () => sdk.admin.stockLocation.list({ limit: 100 }),
  });
  return (
    <div className="grid gap-1.5">
      <Label htmlFor="location" size="small" weight="plus">
        Stock location
      </Label>
      {locations.error ? (
        <Text size="small" role="alert" className="text-ui-fg-error">
          {locations.error.message}
        </Text>
      ) : (
        <Select size="small" value={value} onValueChange={onChange} disabled={locations.isLoading}>
          <Select.Trigger id="location">
            <Select.Value placeholder={locations.isLoading ? "Loading locations…" : "Choose a location"} />
          </Select.Trigger>
          <Select.Content>
            {locations.data?.stock_locations.map((l) => (
              <Select.Item key={l.id} value={l.id}>
                {l.name}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
      )}
    </div>
  );
}

function ShippingProfileField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const profiles = useQuery({
    queryKey: ["missing-list-shipping-profiles"],
    queryFn: () => sdk.admin.shippingProfile.list({ limit: 100 }),
  });
  return (
    <div className="grid gap-1.5">
      <Label htmlFor="shipping-profile" size="small" weight="plus">
        Shipping profile
      </Label>
      {profiles.error ? (
        <Text size="small" role="alert" className="text-ui-fg-error">
          {profiles.error.message}
        </Text>
      ) : (
        <Select size="small" value={value} onValueChange={onChange} disabled={profiles.isLoading}>
          <Select.Trigger id="shipping-profile" aria-describedby="shipping-profile-hint">
            <Select.Value placeholder={profiles.isLoading ? "Loading profiles…" : "Choose a shipping profile"} />
          </Select.Trigger>
          <Select.Content>
            {profiles.data?.shipping_profiles.map((profile) => (
              <Select.Item key={profile.id} value={profile.id}>
                {profile.name}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
      )}
      <Text id="shipping-profile-hint" size="xsmall" className="text-ui-fg-muted">
        Use the profile of your delivery options, or orders with these cards will fail.
      </Text>
    </div>
  );
}

function CreateFooter({ blockers, pending, onCreate }: { blockers: string[]; pending: boolean; onCreate: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4">
      {blockers.length > 0 && (
        <Text id="create-blockers" size="small" className="text-ui-fg-subtle" aria-live="polite">
          To create the draft, {blockers.join(", ")}.
        </Text>
      )}
      <Button
        size="small"
        disabled={pending || blockers.length > 0}
        aria-describedby={blockers.length ? "create-blockers" : undefined}
        isLoading={pending}
        onClick={onCreate}
      >
        Create draft product
      </Button>
    </div>
  );
}
