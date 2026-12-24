import type { CardImage } from "@tcg/api-contracts";
import { AlertDialog, Button, IconButton, Input, Surface } from "@tcg/ui-web";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ImagePlus, Trash2, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { api } from "../../lib/api";

type Pending = { key: string; file: File; preview: string; text: string; cardId: number | null; failed?: boolean };

const norm = (value: string) => value.trim().toLowerCase();
const labelOf = (card: CardImage) =>
  [card.number, card.name].filter(Boolean).join(" · ") +
  (card.variant ? ` (${card.variant})` : "") +
  (card.section && card.section !== "-" ? ` — ${card.section}` : "");

async function pool<T>(items: T[], limit: number, run: (item: T) => Promise<unknown>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await run(queue.shift()!);
  }));
}

const PAGE = 60;

export const CardImagesPanel = ({ checklistId }: { checklistId: string }) => {
  const { t } = useTranslation();
  const listId = useId();
  const query = useQuery({
    queryKey: ["admin", "card-images", checklistId],
    queryFn: async () => (await api.getCardImages(checklistId)).data.data,
  });
  const cards = useMemo(() => query.data ?? [], [query.data]);
  const uploads = usePendingImages(checklistId, cards, query.refetch);

  if (query.isLoading) return <p role="status" className="text-wax-muted">{t("common.loading")}</p>;
  if (query.isError) return <Surface role="alert" className="rounded-xl p-6">{t("admin.collections.images_error")}</Surface>;

  return (
    <div className="grid gap-6">
      <datalist id={listId}>{cards.map((card) => <option key={card.id} value={labelOf(card)} />)}</datalist>
      <UploadSection listId={listId} uploads={uploads} />
      <CardGrid checklistId={checklistId} cards={cards} onChanged={query.refetch} />
    </div>
  );
};

function UploadSection({ listId, uploads }: { listId: string; uploads: ReturnType<typeof usePendingImages> }) {
  const { t } = useTranslation();
  const { pending, progress, linked, linkCounts, byId, pick, discard, setText, save } = uploads;
  const busy = !!progress;
  // Two files on one card would race; the last upload to finish would win.
  const hasDuplicates = [...linkCounts.values()].some((count) => count > 1);
  return (
    <Surface className="grid gap-4 rounded-xl p-5 sm:p-7">
      <p className="max-w-[70ch] text-sm text-wax-muted">{t("admin.collections.images_hint")}</p>
      <label className={`focus-within:ring-ring/20 flex min-h-control-sm w-fit items-center gap-2 rounded-lg border border-dashed border-wax-line px-4 text-sm font-semibold focus-within:ring-4 ${busy ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-ring"}`}>
        <ImagePlus aria-hidden="true" className="size-5 text-primary-600" />
        {t("admin.collections.images_pick")}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy}
          onChange={(event) => { pick(event.target.files); event.target.value = ""; }} />
      </label>
      {pending.length > 0 && (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {pending.map((item) => (
              <PendingRow key={item.key} item={item} listId={listId} busy={busy} card={item.cardId ? byId.get(item.cardId) : undefined}
                shared={(linkCounts.get(item.cardId ?? 0) ?? 0) > 1} onDiscard={() => discard(item)}
                onText={(text) => setText(item.key, text)} />
            ))}
          </ul>
          <Button type="button" className="w-fit" loading={busy} disabled={!linked.length || hasDuplicates} onClick={() => void save()}>
            {progress ? t("admin.collections.images_progress", progress) : t("admin.collections.images_save", { count: linked.length })}
          </Button>
        </>
      )}
      <p role="status" className="sr-only">{progress ? t("admin.collections.images_progress", progress) : ""}</p>
    </Surface>
  );
}

function CardGrid({ checklistId, cards, onChanged }: { checklistId: string; cards: CardImage[]; onChanged: () => Promise<unknown> }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [target, setTarget] = useState<CardImage | null>(null);
  const [removing, setRemoving] = useState(false);
  const term = norm(search);
  const matches = term ? cards.filter((card) => norm(labelOf(card)).includes(term)) : cards;
  // shortcut: renders matches in pages of 60; switch to virtualization if admins page through thousands often.
  const shown = matches.slice(0, limit);

  const remove = async () => {
    if (!target) return;
    setRemoving(true);
    try {
      await api.removeCardImage(checklistId, target.id);
      await onChanged();
      setTarget(null);
    } catch {
      toast.error(t("admin.collections.images_remove_failed"));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <Surface className="grid gap-4 rounded-xl p-5 sm:p-7">
      <Input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setLimit(PAGE); }}
        placeholder={t("admin.collections.images_search")} aria-label={t("admin.collections.images_search")} />
      <p className="text-xs text-wax-muted" aria-live="polite">{t("admin.collections.images_count", { shown: shown.length, count: matches.length })}</p>
      {shown.length === 0 ? <p className="text-sm text-wax-muted">{t("admin.collections.images_empty")}</p> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {shown.map((card) => <CardTile key={card.id} card={card} onRemove={() => setTarget(card)} />)}
        </ul>
      )}
      {shown.length < matches.length && (
        <Button type="button" variant="outline" className="w-fit justify-self-center" onClick={() => setLimit((value) => value + PAGE)}>
          {t("admin.collections.images_more")}
        </Button>
      )}
      <AlertDialog.Root open={!!target} onOpenChange={(open) => { if (!open && !removing) setTarget(null); }}>
        <AlertDialog.Content>
          <AlertDialog.Title>{t("admin.collections.images_remove_title")}</AlertDialog.Title>
          <AlertDialog.Description>{t("admin.collections.images_remove_description", { card: target ? labelOf(target) : "" })}</AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialog.Cancel asChild><Button variant="outline" disabled={removing}>{t("common.cancel")}</Button></AlertDialog.Cancel>
            <Button tone="danger" loading={removing} onClick={() => void remove()}>{t("admin.collections.images_remove_confirm")}</Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </Surface>
  );
}

type PendingRowProps = { item: Pending; listId: string; busy: boolean; card?: CardImage; shared: boolean; onDiscard: () => void; onText: (text: string) => void };

function statusOf(item: Pending, card: CardImage | undefined, shared: boolean) {
  if (item.failed) return "images_upload_failed";
  if (!card) return "images_unlinked";
  if (shared) return "images_duplicate";
  return card.imageUrl ? "images_replaces" : null;
}

function PendingRow({ item, listId, busy, card, shared, onDiscard, onText }: PendingRowProps) {
  const { t } = useTranslation();
  const status = statusOf(item, card, shared);
  const warn = status === "images_upload_failed" || status === "images_duplicate";
  return (
    <li className={`flex gap-3 rounded-lg border p-3 ${item.failed ? "border-status-danger-border" : "border-wax-line"}`}>
      <img src={item.preview} alt="" className="size-20 shrink-0 rounded-md object-cover" />
      <div className="grid min-w-0 flex-1 content-start gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-wax-muted" title={item.file.name}>{item.file.name}</span>
          <IconButton type="button" variant="ghost" size="sm" disabled={busy} aria-label={t("admin.collections.images_discard", { file: item.file.name })}
            onClick={onDiscard}><X aria-hidden="true" className="size-4" /></IconButton>
        </div>
        <Input size="sm" list={listId} value={item.text} disabled={busy} placeholder={t("admin.collections.images_search")}
          aria-label={t("admin.collections.images_link", { file: item.file.name })}
          onChange={(event) => onText(event.target.value)} />
        {status && (
          <span className={`flex items-center gap-1 text-xs ${warn ? "text-status-danger-fg" : "text-wax-muted"}`}>
            {warn && <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />}
            {t(`admin.collections.${status}`)}
          </span>
        )}
      </div>
    </li>
  );
}

function CardTile({ card, onRemove }: { card: CardImage; onRemove: () => void }) {
  const { t } = useTranslation();
  return (
    <li className="grid content-start gap-1.5 rounded-lg border border-wax-line p-2">
      {card.imageUrl
        ? <img src={card.imageUrl} alt="" loading="lazy" decoding="async" className="aspect-[3/4] w-full rounded-md object-cover" />
        : <div className="grid aspect-[3/4] place-items-center rounded-md bg-wax-input/50 text-xs text-wax-muted">{t("admin.collections.images_none")}</div>}
      <div className="flex items-start justify-between gap-1">
        <span className="min-w-0 text-xs"><bdi className="font-bold tabular-nums">{card.number}</bdi> <span className="line-clamp-2 text-wax-muted">{card.name}{card.variant ? ` (${card.variant})` : ""}</span></span>
        {card.imageUrl && (
          <IconButton type="button" variant="ghost" size="sm" aria-label={t("admin.collections.images_remove", { number: card.number })}
            onClick={onRemove}><Trash2 aria-hidden="true" className="size-4" /></IconButton>
        )}
      </div>
    </li>
  );
}

/** Picked files, their card links (auto by file name, or chosen) and the upload run. */
function usePendingImages(checklistId: string, cards: CardImage[], onSaved: () => Promise<unknown>) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<Pending[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const previews = useRef(new Set<string>());
  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const { byLabel, byNumber, byId } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of cards) counts.set(norm(card.number), (counts.get(norm(card.number)) ?? 0) + 1);
    return {
      byLabel: new Map(cards.map((card) => [labelOf(card), card])),
      // A number shared by several cards (variants, repeated sections) matches none, so no image lands on the wrong card.
      byNumber: new Map(cards.filter((card) => counts.get(norm(card.number)) === 1).map((card) => [norm(card.number), card])),
      byId: new Map(cards.map((card) => [card.id, card])),
    };
  }, [cards]);
  const resolve = (text: string) => byLabel.get(text) ?? byNumber.get(norm(text)) ?? null;
  const setText = (key: string, text: string) =>
    setPending((items) => items.map((entry) => entry.key === key ? { ...entry, text, cardId: resolve(text)?.id ?? null } : entry));

  const pick = (files: FileList | null) => {
    if (!files) return;
    const added = [...files].map((file, index) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      const card = byNumber.get(norm(file.name.replace(/\.[^.]+$/, "")));
      return { key: `${Date.now()}-${index}-${file.name}`, file, preview, text: card ? labelOf(card) : "", cardId: card?.id ?? null };
    });
    setPending((items) => [...items, ...added]);
  };
  const discard = (item: Pending) => {
    URL.revokeObjectURL(item.preview);
    previews.current.delete(item.preview);
    setPending((items) => items.filter((entry) => entry.key !== item.key));
  };
  const linkCounts = new Map<number, number>();
  for (const item of pending) if (item.cardId) linkCounts.set(item.cardId, (linkCounts.get(item.cardId) ?? 0) + 1);
  const linked = pending.filter((item) => item.cardId);

  const save = async () => {
    const failed = new Set<string>();
    setProgress({ done: 0, total: linked.length });
    await pool(linked, 4, async (item) => {
      try {
        await api.uploadCardImage(checklistId, item.cardId!, item.file);
        discard(item);
      } catch {
        failed.add(item.key);
      }
      setProgress((value) => value && { ...value, done: value.done + 1 });
    });
    setPending((items) => items.map((item) => ({ ...item, failed: failed.has(item.key) })));
    setProgress(null);
    await onSaved();
    if (failed.size) toast.error(t("admin.collections.images_failed", { count: failed.size }));
    else toast.success(t("admin.collections.images_saved"));
  };

  return { pending, progress, linked, linkCounts, byId, pick, discard, setText, save };
}
