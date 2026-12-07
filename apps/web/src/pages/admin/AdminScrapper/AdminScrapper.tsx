import { useChecklists, useScrapperList } from "@tcg/react-query";
import { Button, DataTable, IconButton, PageHeading } from "@tcg/ui-web";
import { ChevronDown, Link, Plus } from "lucide-react";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../../lib/api";
import { isAxiosError } from "axios";
import type { Checklist, ScrapperCollection } from "@tcg/api-contracts";
import { ScrapperModal } from "../../../components/patterns/ScrapperModal";

export const AdminScrapper = () => {
  const { data, refetch } = useScrapperList();
  const { data: checklists = [], refetch: refetchChecklists } = useChecklists();

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const { t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const toggleExpanded = (id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOnClose = (open: boolean) => {
    setIsDialogOpen(open);
  };

  return (
    <div className="grid gap-8">
      <ScrapperModal open={isDialogOpen} onOpenChange={handleOnClose} />
      <PageHeading
        size="xl"
        title={"Scrapper Jobs"}
        // description={t("admin.categories.subtitle")}
        actions={
          <div className="flex gap-4">
            <Button onClick={() => setIsDialogOpen(true)}>
              View Collections
            </Button>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus aria-hidden="true" className="size-4" />
              Add Scrapper Job
            </Button>
          </div>
        }
      />

      <DataTable.Root scrollLabel="Scrapper jobs">
        <DataTable.Table className="min-w-190">
          <DataTable.Header>
            <DataTable.Row>
              <DataTable.Head className="w-14">
                <span className="sr-only">Expand job</span>
              </DataTable.Head>
              <DataTable.Head>Job / collection</DataTable.Head>
              <DataTable.Head>Source</DataTable.Head>
              <DataTable.Head>Year</DataTable.Head>
              <DataTable.Head>Scrapped at</DataTable.Head>
            </DataTable.Row>
          </DataTable.Header>
          <DataTable.Body>
            {data?.data.map((scrapper) => {
              const isExpanded = expandedIds.has(scrapper.job.name);
              const children = scrapper.collections ?? [];

              return (
                <Fragment key={scrapper.job.name}>
                  <DataTable.Row tone="muted">
                    <DataTable.Cell className="py-3">
                      <IconButton
                        variant="ghost"
                        aria-label={t(
                          isExpanded
                            ? "admin.categories.collapse"
                            : "admin.categories.expand",
                          { name: scrapper.job.name }
                        )}
                        aria-expanded={isExpanded}
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleExpanded(scrapper.job.name);
                        }}
                        disabled={children.length === 0}
                      >
                        <ChevronDown
                          aria-hidden="true"
                          className={`size-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                        />
                      </IconButton>
                    </DataTable.Cell>
                    <DataTable.Cell
                      colSpan={4}
                      className="font-bold text-wax-ink"
                    >
                      {scrapper.job.name}
                    </DataTable.Cell>
                  </DataTable.Row>

                  {isExpanded &&
                    children.map((collection) => (
                      <DataTable.Row
                        key={`${scrapper.job.name}-${collection.name}`}
                      >
                        <DataTable.Cell />
                        <DataTable.Cell>
                          <ScrapeReview job={scrapper.job.name} entry={collection}
                            checklists={checklists} refresh={async () => { await Promise.all([refetch(), refetchChecklists()]); }} />
                        </DataTable.Cell>
                        <DataTable.Cell>
                          {(collection.content.sourceUrl ?? collection.content.requestedUrl) && <Button variant="ghost" asChild>
                            <a
                              target="_blank"
                              rel="noreferrer"
                              href={collection.content.sourceUrl ?? collection.content.requestedUrl}
                            >
                              Open Source
                              <Link size={14} />
                            </a>
                          </Button>}
                        </DataTable.Cell>
                        <DataTable.Cell>
                          {collection.content.year}
                        </DataTable.Cell>
                        <DataTable.Cell>
                          {collection.content.scrapedAt ? new Date(collection.content.scrapedAt).toUTCString() : "—"}
                        </DataTable.Cell>
                      </DataTable.Row>
                    ))}
                </Fragment>
              );
            })}
          </DataTable.Body>
        </DataTable.Table>
      </DataTable.Root>
    </div>
  );
};

function ScrapeReview({ job, entry, checklists, refresh }: {
  job: string;
  entry: ScrapperCollection["collections"][number];
  checklists: Checklist[];
  refresh: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const { content } = entry;
  const [selection, setSelection] = useState<{ id: string; version?: number }>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = content.outcome === "review" || content.outcome === "relink";
  const relink = content.outcome === "relink";
  const available = checklists.filter((checklist) =>
    checklist.status !== "archived" && (!relink || Number(checklist.id) === content.checklistId),
  );
  const approve = async () => {
    if (!selection || saving) return;
    setSaving(true);
    setError("");
    try {
      await api.approveScrape(job, entry.name.replace(/\.json$/, ""), {
        checklistId: selection.id === "new" ? null : Number(selection.id),
        expectedChecklistVersion: selection.version,
      });
      setSelection(undefined);
      await refresh();
    } catch (err) {
      setError(isAxiosError(err) ? err.response?.data?.error?.message ?? t("admin.scraper.approval_error") : t("admin.scraper.approval_error"));
      if (isAxiosError(err) && err.response?.status === 409) {
        setSelection(undefined);
        await refresh();
      }
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="grid gap-2">
      <span>{content.title ?? content.requestedUrl ?? entry.name}</span>
      {content.outcome && <span className="text-sm text-wax-muted">{t(`admin.scraper.${content.outcome}`)}</span>}
      {content.reason && <span className="text-sm text-wax-muted">{content.reason}</span>}
      {pending && (
        <>
          <p className="text-sm text-wax-muted">
            {t(
              content.advertisedCardCount === content.checklistCardCount && content.skippedRows === 0
                ? "admin.scraper.complete_preview"
                : "admin.scraper.partial_preview",
              { count: content.checklistCardCount },
            )}
          </p>
          {relink && <p className="text-sm break-all">{t("admin.scraper.redirect", {
            before: content.requestedUrl, after: content.sourceUrl,
          })}</p>}
          <label className="grid gap-1 text-sm">
            {t("admin.scraper.target")}
            <select className="min-h-11 rounded-md border border-wax-line bg-wax-input px-2"
              value={selection?.id ?? ""} onChange={(event) => {
                const id = event.target.value;
                setSelection(id ? { id, version: available.find((item) => String(item.id) === id)?.version } : undefined);
              }}>
              <option value="">{t("admin.scraper.choose_target")}</option>
              {!relink && <option value="new">{t("admin.scraper.create")}</option>}
              {available.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.year})</option>)}
            </select>
          </label>
          <Button type="button" size="sm" variant="outline" loading={saving}
            disabled={!selection || (selection.id !== "new" && selection.version === undefined)}
            onClick={() => void approve()}>
            {t(relink ? "admin.scraper.approve_relink" : "admin.scraper.approve")}
          </Button>
        </>
      )}
      {error && <p role="alert" className="text-sm">{error}</p>}
    </div>
  );
}
