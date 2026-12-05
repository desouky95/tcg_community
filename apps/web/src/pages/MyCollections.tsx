import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import { api } from "../lib/api";

type CollectionSummary = { id: number; slug: string; name: string; totalCards: number; owned: number; wanted: number; offered: number };

export default function MyCollections() {
  const { t } = useTranslation();
  const { data: summaries = [], isLoading, isError } = useQuery<CollectionSummary[]>({
    queryKey: ["collection-summaries"],
    queryFn: async () => (await api.http.get("/account/collections")).data.data,
  });

  return (
    <Layout>
      <div className="wax-workspace-view pb-16">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-wax-ink pb-5 pt-4">
          <div>
            <h1 className="font-display text-3xl font-bold leading-[1.05] tracking-[-0.03em] text-wax-ink md:text-4xl">{t("dashboard.my_collections")}</h1>
            <p className="mt-2 text-wax-muted">{t("dashboard.my_collections_subtitle")}</p>
          </div>
          {summaries.length > 0 && (
            <p className="font-display text-2xl font-bold tabular-nums text-wax-ink">
              {summaries.length} <span className="text-sm font-semibold text-wax-muted">{t("dashboard.collection_count")}</span>
            </p>
          )}
        </header>

        {isLoading ? (
          <p role="status" className="py-8 text-wax-muted">{t("dashboard.my_collections_loading")}</p>
        ) : isError ? (
          <p role="alert" className="py-8 text-wax-muted">{t("dashboard.my_collections_error")}</p>
        ) : summaries.length === 0 ? (
          <div className="mt-8 rounded-2xl border-2 border-dashed border-wax-line px-6 py-20 text-center">
            <p className="font-semibold text-wax-muted">{t("dashboard.my_collections_empty")}</p>
            <Link to="/" className="focus-ring mt-4 inline-block font-bold text-primary-500 underline decoration-primary-500/30 underline-offset-4 hover:text-primary-600">
              {t("dashboard.catalogue_title")}
            </Link>
          </div>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 md:gap-4">
            {summaries.map((item) => {
              const pct = item.totalCards ? Math.round((item.owned / item.totalCards) * 100) : 0;
              return (
                <li key={item.id}>
                  <Link
                    to={`/collection/${item.slug}`}
                    className="focus-ring group flex h-full flex-col rounded-xl border border-wax-line bg-card p-5 transition-colors hover:border-wax-ink"
                  >
                    <div className="mb-5 flex items-start justify-between gap-3">
                      <h2 className="font-display text-lg font-bold leading-tight text-wax-ink [text-wrap:balance]"><bdi>{item.name}</bdi></h2>
                      <span className="font-display text-lg font-bold tabular-nums text-primary-500">{pct}%</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={item.totalCards}
                      aria-valuenow={item.owned}
                      aria-label={t("dashboard.owned_progress", { owned: item.owned, total: item.totalCards })}
                      className="mt-auto h-1.5 overflow-hidden rounded-full bg-wax-line/60"
                    >
                      <div className="h-full rounded-full bg-primary-500" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-3 text-sm font-semibold tabular-nums text-wax-ink">{t("dashboard.owned_progress", { owned: item.owned, total: item.totalCards })}</p>
                    <p className="mt-0.5 text-sm tabular-nums text-wax-muted">{t("dashboard.collection_activity", { wanted: item.wanted, offered: item.offered })}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Layout>
  );
}
