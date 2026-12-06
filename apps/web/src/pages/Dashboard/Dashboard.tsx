import { Link } from "react-router-dom";
import { ArrowUpRight, Search } from "lucide-react";
import {
  ChecklistCard,
  ChecklistListItem,
  Input,
  LoadingGrid,
  ViewToggle,
  type LinkComponent,
} from "@tcg/ui-web";
import Layout from "../../components/Layout";
import { useDashboard } from "./dashboard.hook";

const RouterLink = Link as unknown as LinkComponent;

const chip =
  "focus-ring inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors";
const chipState = (active: boolean) =>
  active
    ? "border-wax-ink bg-wax-ink text-background"
    : "border-wax-line text-wax-muted hover:border-wax-ink hover:text-wax-ink";

export function Dashboard() {
  const {
    categories,
    checklists,
    categorySelected,
    handleCategorySelect,
    isLoading,
    catalogueError,
    setViewMode,
    t,
    viewMode,
    query,
    setQuery,
    clear,
  } = useDashboard();

  const activeParent = categories?.data.find(
    (cat) => categorySelected?.category === cat.slug || categorySelected?.parent === cat.slug,
  );

  return (
    <Layout>
      <div className="wax-workspace-view">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-5 pt-4">
          <div>
            <h1 className="font-display text-3xl font-bold leading-[1.05] tracking-[-0.03em] text-wax-ink md:text-4xl">
              {t("dashboard.catalogue_title")}
            </h1>
            <p className="mt-2 text-wax-muted">
              <strong className="font-display tabular-nums text-wax-ink">{checklists.length}</strong>{" "}
              {t("dashboard.collection_count")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/my-collections"
              className="focus-ring inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-wax-ink underline decoration-accent-500 decoration-2 underline-offset-4 hover:decoration-wax-ink"
            >
              {t("dashboard.my_collections")}
              <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
            <ViewToggle
              value={viewMode}
              onChange={setViewMode}
              labels={{ grid: t("checklists.view_grid"), list: t("checklists.view_list") }}
            />
          </div>
        </header>

        <div className="sticky top-0 z-10 -mx-1 border-y border-wax-line bg-background/95 px-1 py-3 backdrop-blur-sm">
          <label className="relative block">
            <span className="sr-only">{t("common.search")}</span>
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-wax-muted" aria-hidden="true" />
            <Input
              type="search"
              value={query || ""}
              name="search"
              placeholder={t("common.search")}
              className="ps-10"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <nav aria-label={t("dashboard.categories")} className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
            <button type="button" aria-pressed={!categorySelected} onClick={() => handleCategorySelect(null)} className={`${chip} ${chipState(!categorySelected)}`}>
              {t("dashboard.all")}
            </button>
            {categories?.data.map((cat) => {
              const active = activeParent?.slug === cat.slug;
              return (
                <button key={cat.id} type="button" aria-pressed={active} onClick={() => handleCategorySelect(cat.slug)} className={`${chip} ${chipState(active)}`}>
                  {cat.name}
                </button>
              );
            })}
          </nav>
          {activeParent && activeParent.children.length > 0 && (
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1 ps-3 [scrollbar-width:thin]">
              {activeParent.children.map((sub) => {
                const active = categorySelected?.category === sub.slug;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleCategorySelect(active ? activeParent.slug : sub.slug)}
                    className={`focus-ring inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1 text-sm transition-colors ${active ? "bg-primary-500/10 font-bold text-wax-ink" : "text-wax-muted hover:text-wax-ink"}`}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-6">
          {isLoading ? (
            <LoadingGrid label={t("dashboard.catalogue_loading")} />
          ) : catalogueError ? (
            <p role="alert" className="py-6 text-wax-muted">{t("dashboard.catalogue_error")}</p>
          ) : checklists.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-wax-line py-20 text-center">
              <p className="font-semibold text-wax-muted">{t("dashboard.no_results")}</p>
              <button type="button" onClick={clear} className="focus-ring mt-4 font-bold text-wax-ink underline decoration-accent-500 decoration-2 underline-offset-4 hover:decoration-wax-ink">
                {t("dashboard.clear")}
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 items-stretch gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 md:gap-4">
              {checklists.map((list) => (
                <ChecklistCard key={list.id} compact checklist={list} href={`/collection/${list.slug}`} Link={RouterLink} />
              ))}
            </div>
          ) : (
            <div className="grid gap-3">
              {checklists.map((list) => (
                <ChecklistListItem key={list.id} checklist={list} href={`/collection/${list.slug}`} Link={RouterLink} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
