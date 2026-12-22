import { XMark } from "@medusajs/icons";
import { Button, Heading, IconButton, Input, Label, Text, toast } from "@medusajs/ui";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { sdk } from "../../../lib/client";

export type ImageCard = { id: string; number: string; name: string; thumbnail: string | null };
type Picked = { key: string; file: File; preview: string };

const KEEP = "current";
const norm = (value: string) => value.trim().toLowerCase();

const chunk = <T,>(items: T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));

async function pool<T>(items: T[], limit: number, run: (item: T) => Promise<unknown>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await run(queue.shift()!);
  }));
}

type ProductImages = { product: { images?: { id: string; url: string }[] | null } };

export function BulkImagesSection({ productId, cards, onSaved }: { productId: string; cards: ImageCard[]; onSaved: () => Promise<unknown> }) {
  const listId = useId();
  const [picked, setPicked] = useState<Picked[]>([]);
  // Card number typed for each image, keyed by image.
  const [assigned, setAssigned] = useState<Record<string, string>>({});
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState("");
  const previews = useRef(new Set<string>());
  // Catalog lists can repeat a number across sections; such numbers match no card rather than the wrong one.
  // shortcut: images for a repeated number can't be assigned here; add section-qualified numbers if lists need it.
  const { byNumber, shared } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of cards) if (card.number) counts.set(norm(card.number), (counts.get(norm(card.number)) ?? 0) + 1);
    return {
      byNumber: new Map(cards.filter((card) => counts.get(norm(card.number)) === 1).map((card) => [norm(card.number), card])),
      shared: new Set([...counts].filter(([, count]) => count > 1).map(([key]) => key)),
    };
  }, [cards]);
  const cardOf = (item: Picked) => byNumber.get(norm(assigned[item.key] ?? "")) ?? null;

  const groups = useMemo(() => {
    const map = new Map<string, { card: ImageCard; files: Picked[] }>();
    for (const item of picked) {
      const card = byNumber.get(norm(assigned[item.key] ?? ""));
      if (!card) continue;
      const group = map.get(card.id) ?? { card, files: [] };
      group.files.push(item);
      map.set(card.id, group);
    }
    return [...map.values()];
  }, [assigned, byNumber, picked]);
  const unassigned = picked.length - groups.reduce((sum, group) => sum + group.files.length, 0);
  // A card's thumbnail is the admin's pick while it is still valid, else its first assigned image.
  const thumbnailOf = (group: { card: ImageCard; files: Picked[] }) => {
    const pick = choice[group.card.id];
    return pick === KEEP && group.card.thumbnail ? KEEP : group.files.find((item) => item.key === pick)?.key ?? group.files[0].key;
  };

  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function release(items: Picked[]) {
    for (const item of items) {
      URL.revokeObjectURL(item.preview);
      previews.current.delete(item.preview);
    }
  }

  function reset() {
    release(picked);
    setPicked([]);
    setAssigned({});
    setChoice({});
  }

  function add(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = [...(input.files ?? [])];
    input.value = "";
    const stamp = Date.now();
    const next = files.map((file, index) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { key: `${stamp}-${index}`, file, preview };
    });
    setPicked((current) => [...current, ...next]);
  }

  function remove(item: Picked) {
    release([item]);
    setPicked((current) => current.filter((entry) => entry.key !== item.key));
  }

  const save = useMutation({
    mutationFn: async () => {
      const files = groups.flatMap((group) => group.files);
      const urls = new Map<string, string>();
      let done = 0;
      for (const batch of chunk(files, 10)) {
        setProgress(`Uploading images ${done + 1}–${done + batch.length} of ${files.length}…`);
        const { files: uploaded } = await sdk.admin.upload.create({ files: batch.map((item) => item.file) });
        batch.forEach((item, index) => urls.set(item.key, uploaded[index].url));
        done += batch.length;
      }

      setProgress("Adding images to the product…");
      const { product } = await sdk.client.fetch<ProductImages>(`/admin/products/${productId}`, { query: { fields: "id,images.id,images.url" } });
      const existing = (product.images ?? []).map(({ id, url }) => ({ id, url }));
      const updated = await sdk.client.fetch<ProductImages>(`/admin/products/${productId}`, {
        method: "POST",
        query: { fields: "id,images.id,images.url" },
        body: { images: [...existing, ...files.map((item) => ({ url: urls.get(item.key)! }))] },
      });
      const imageIds = new Map((updated.product.images ?? []).map((image) => [image.url, image.id]));

      setProgress("Linking images to cards…");
      await pool(groups, 5, (group) =>
        sdk.client.fetch(`/admin/products/${productId}/variants/${group.card.id}/images/batch`, {
          method: "POST",
          body: { add: group.files.map((item) => imageIds.get(urls.get(item.key)!)).filter(Boolean) },
        }),
      );

      setProgress("Setting thumbnails…");
      const thumbnails = groups.flatMap((group) => {
        const key = thumbnailOf(group);
        return key === KEEP ? [] : [{ id: group.card.id, thumbnail: urls.get(key)! }];
      });
      for (const update of chunk(thumbnails, 100)) {
        await sdk.client.fetch(`/admin/products/${productId}/variants/batch`, { method: "POST", body: { update } });
      }
      return groups.length;
    },
    onSuccess: async (count) => {
      await onSaved();
      reset();
      toast.success(`Images saved for ${count} card${count === 1 ? "" : "s"}`);
    },
    // Earlier steps may have saved; uploading again would add duplicates, so send the admin to check first.
    onError: (error) => toast.error(`${error.message}. Some images may already be saved; reload to check before retrying.`),
    onSettled: () => setProgress(""),
  });

  return (
    <section aria-labelledby="images-heading" className="grid gap-3 px-6 py-4">
      <Heading level="h2" id="images-heading">
        Card images
      </Heading>
      <Label htmlFor="card-images" size="small" className="text-ui-fg-subtle">
        Upload images, then assign each one to a card by its number. A card can have several images; pick which one is its thumbnail. The storefront, cart and checkout show the thumbnail.
      </Label>
      <Input id="card-images" type="file" multiple accept="image/png,image/jpeg,image/webp,image/avif" className="max-w-sm" disabled={save.isPending} onChange={add} />
      <datalist id={listId}>
        {cards.map((card) => (
          <option key={card.id} value={card.number}>{card.name}</option>
        ))}
      </datalist>

      {picked.length > 0 && (
        <>
          <Text size="small" aria-live="polite">
            {picked.length} image{picked.length === 1 ? "" : "s"} · {groups.length} card{groups.length === 1 ? "" : "s"} assigned{unassigned ? ` · ${unassigned} not assigned (skipped on save)` : ""}
          </Text>
          <ul className="grid max-h-[32rem] grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3 overflow-auto">
            {picked.map((item) => {
              const card = cardOf(item);
              const typed = assigned[item.key] ?? "";
              const inputId = `assign-${item.key}`;
              return (
                <li key={item.key} className="relative grid gap-1.5 rounded-lg border border-ui-border-base p-2">
                  <IconButton size="2xsmall" variant="transparent" className="absolute end-1 top-1" aria-label={`Remove ${item.file.name}`} disabled={save.isPending} onClick={() => remove(item)}>
                    <XMark />
                  </IconButton>
                  <img src={item.preview} alt="" className="h-32 w-full rounded-md bg-ui-bg-subtle object-contain" />
                  <Text size="xsmall" className="truncate text-ui-fg-subtle" title={item.file.name}>{item.file.name}</Text>
                  <Label htmlFor={inputId} size="xsmall" className="sr-only">Card for {item.file.name}</Label>
                  <Input
                    id={inputId}
                    size="small"
                    list={listId}
                    placeholder="Card number"
                    value={typed}
                    aria-invalid={!!typed && !card}
                    disabled={save.isPending}
                    onChange={(event) => setAssigned({ ...assigned, [item.key]: event.target.value })}
                  />
                  <Text size="xsmall" className={`truncate ${typed && !card ? "text-ui-fg-error" : "text-ui-fg-subtle"}`}>
                    {card ? card.name : typed ? (shared.has(norm(typed)) ? "Several cards have this number" : "No card with this number") : "Not assigned"}
                  </Text>
                </li>
              );
            })}
          </ul>

          {groups.length > 0 && (
            <>
              <Heading level="h3">Thumbnails</Heading>
              <ul className="grid max-h-[24rem] gap-2 overflow-auto">
                {groups.map((group) => {
                  const { card, files } = group;
                  const selected = thumbnailOf(group);
                  const pick = (value: string) => setChoice({ ...choice, [card.id]: value });
                  return (
                    <li key={card.id} className="flex flex-wrap items-center gap-4 rounded-lg border border-ui-border-base px-3 py-2">
                      <div className="w-40 min-w-0">
                        <Text size="small" weight="plus">{card.number}</Text>
                        <Text size="small" className="truncate text-ui-fg-subtle">{card.name}</Text>
                      </div>
                      <fieldset className="flex flex-wrap gap-2">
                        <legend className="sr-only">Thumbnail for {card.number}</legend>
                        {card.thumbnail && <ThumbOption name={card.id} value={KEEP} src={card.thumbnail} label="Keep current" checked={selected === KEEP} onPick={pick} />}
                        {files.map((item) => (
                          <ThumbOption key={item.key} name={card.id} value={item.key} src={item.preview} label={item.file.name} checked={selected === item.key} onPick={pick} />
                        ))}
                      </fieldset>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Text size="small" className="text-ui-fg-subtle" aria-live="polite">{progress}</Text>
            <Button size="small" variant="secondary" disabled={save.isPending} onClick={reset}>
              Clear
            </Button>
            <Button size="small" isLoading={save.isPending} disabled={!groups.length || save.isPending} onClick={() => save.mutate()}>
              Save images
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function ThumbOption({ name, value, src, label, checked, onPick }: { name: string; value: string; src: string; label: string; checked: boolean; onPick: (value: string) => void }) {
  return (
    <label className="grid w-16 cursor-pointer justify-items-center gap-1 text-center" title={label}>
      <input type="radio" name={`thumb-${name}`} value={value} checked={checked} onChange={() => onPick(value)} className="peer sr-only" />
      <img src={src} alt="" className="h-20 w-[3.75rem] rounded-md border border-ui-border-base bg-ui-bg-subtle object-contain peer-checked:ring-2 peer-checked:ring-ui-border-interactive peer-focus-visible:outline peer-focus-visible:outline-2" />
      <span className="w-full truncate text-[11px] text-ui-fg-subtle">
        {checked ? <>Thumbnail<span className="sr-only">: {label}</span></> : label}
      </span>
    </label>
  );
}
