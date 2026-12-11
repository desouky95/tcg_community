import { useChecklists, useScrapperList } from "@tcg/react-query";
import { Button, DataTable, EmptyState, IconButton, PageHeading } from "@tcg/ui-web";
import { ChevronDown, Link } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../../lib/api";
import { isAxiosError } from "axios";
import type { Checklist, ScrapperCollection } from "@tcg/api-contracts";
import { ScrapperModal } from "../../../components/patterns/ScrapperModal";

export const AdminScrapper = () => {
  const { data, isLoading, isError, refetch } = useScrapperList();
  const jobs = data?.data ?? [];
  const showState = !isLoading && jobs.length === 0;
  const { data: checklists = [], refetch: refetchChecklists } = useChecklists();

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const refreshOnFocus = () => void refetch({ cancelRefetch: false });
    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, [refetch]);

  const toggleExpanded = (id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="grid grid-cols-1 gap-8">
      <PageHeading
        size="xl"
        title={t("admin.scraper.title")}
        actions={<ScrapperModal />}
      />

      {showState ? (
        <EmptyState role={isError ? "alert" : undefined}>
          <div>
            <p className="font-display text-xl font-bold">
              {t(isError ? "admin.scraper_history.error_title" : "admin.scraper_history.empty_title")}
            </p>
            <p className="mt-1 text-sm text-wax-muted">
              {t(isError ? "admin.scraper_history.error_description" : "admin.scraper_history.empty_description")}
            </p>
          </div>
        </EmptyState>
      ) : (
        <DataTable.Root
          dir={i18n.dir()}
          scrollLabel={t("admin.navigation.scrapper")}
          viewportClassName="overscroll-auto overscroll-x-contain"
        >
          <DataTable.Table className="min-w-190">
            <DataTable.Header>
              <DataTable.Row>
                <DataTable.Head className="w-14">
                  <span className="sr-only">{t("admin.scraper.job_details")}</span>
                </DataTable.Head>
                <DataTable.Head>{t("admin.scraper.job_collection")}</DataTable.Head>
                <DataTable.Head>{t("admin.scraper.source")}</DataTable.Head>
                <DataTable.Head>{t("admin.scraper.year")}</DataTable.Head>
                <DataTable.Head>{t("admin.scraper_history.date")}</DataTable.Head>
              </DataTable.Row>
            </DataTable.Header>
            <DataTable.Body aria-busy={isLoading}>
              {isLoading && <DataTable.LoadingRows columns={5} label={t("common.loading")} />}
              {jobs.map(({ job, collections }) => {
                const isExpanded = expandedIds.has(job.name);
                const children = collections ?? [];

                return (
                  <Fragment key={job.name}>
                    <DataTable.Row tone="muted">
                      <DataTable.Cell className="py-3">
                        <IconButton
                          variant="ghost"
                          aria-label={t(
                            isExpanded
                              ? "admin.scraper.hide_job"
                              : "admin.scraper.show_job",
                            { name: job.name }
                          )}
                          aria-expanded={isExpanded}
                          onClick={(event) => {
                            event.stopPropagation();
                            toggleExpanded(job.name);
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
                        colSpan={3}
                        className="font-bold text-wax-ink"
                      >
                        {job.name}
                        {job.status && job.status !== "completed" && (
                          <p className="text-sm font-normal text-wax-muted">
                            {t(`admin.scraper_history.${job.status}`)}
                          </p>
                        )}
                      </DataTable.Cell>
                      <DataTable.Cell>
                        {job.createdAt ? new Date(job.createdAt).toLocaleString(i18n.language) : "—"}
                      </DataTable.Cell>
                    </DataTable.Row>

                    {isExpanded &&
                      children.map((collection) => (
                        <DataTable.Row
                          key={`${job.name}-${collection.name}`}
                        >
                          <DataTable.Cell />
                          <DataTable.Cell>
                            <ScrapeReview job={job.name} entry={collection}
                              checklists={checklists} refresh={async () => { await Promise.all([refetch(), refetchChecklists()]); }} />
                          </DataTable.Cell>
                          <DataTable.Cell>
                            {(collection.content.sourceUrl ?? collection.content.requestedUrl) && <Button variant="ghost" asChild>
                              <a
                                target="_blank"
                                rel="noreferrer"
                                href={collection.content.sourceUrl ?? collection.content.requestedUrl}
                              >
                                {t("admin.scraper.open_source")}
                                <Link size={14} />
                              </a>
                            </Button>}
                          </DataTable.Cell>
                          <DataTable.Cell>
                            {collection.content.year}
                          </DataTable.Cell>
                          <DataTable.Cell>
                            {collection.content.scrapedAt
                              ? new Date(collection.content.scrapedAt).toLocaleString(i18n.language, {
                                  timeZone: "UTC",
                                  timeZoneName: "short",
                                })
                              : "—"}
                          </DataTable.Cell>
                        </DataTable.Row>
                      ))}
                  </Fragment>
                );
              })}
            </DataTable.Body>
          </DataTable.Table>
        </DataTable.Root>
      )}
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
