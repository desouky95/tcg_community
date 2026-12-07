import { isAxiosError } from "axios";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useChecklist } from "../hooks/useChecklists";
import {
  useUserChecklist,
  useUpdateUserChecklist,
} from "../hooks/useUserChecklists";
import Layout from "../components/Layout";
import { Save, FileSpreadsheet, Settings2, X } from "lucide-react";
import { cn } from "@tcg/ui-web";
import { BackButton } from "../components/common/BackButton";
import { useTranslation } from "react-i18next";
import { toast } from "react-hot-toast";
import { api } from "../lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useMediaQuery } from "@reactuses/core";
import CollectionControls from "../components/collections/CollectionControls";
import {
  AlertDialog,
  Button,
  Checkbox,
  Dialog,
  Field,
  IconButton,
  PageHeading,
  Skeleton,
  Surface,
  Textarea,
} from "@tcg/ui-web";

export default function CollectionEdit() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const { data: checklist, isLoading: checklistLoading, refetch: refetchChecklist } = useChecklist(id);
  const {
    data: userProgress,
    isLoading: progressLoading,
    refetch: refetchProgress,
  } = useUserChecklist(id!);

  const updateMutation = useUpdateUserChecklist();
  const dirty = useRef(false);
  const [unsaved, setUnsaved] = useState(false);
  const markDirty = () => {
    dirty.current = true;
    setUnsaved(true);
  };
  const [loadedChecklistVersion, setLoadedChecklistVersion] = useState<number>();
  const [loadedVersion, setLoadedVersion] = useState<number | null>(null);
  const [stale, setStale] = useState(false);

  const [missingList, setMissingList] = useState(
    userProgress?.data?.missingList,
  );
  const [duplicatesList, setDuplicatesList] = useState(
    userProgress?.data?.duplicatesList,
  );
  const [collectedList, setCollectedList] = useState(
    userProgress?.data?.collectedList,
  );
  const [treatEmptyAsMissing, setTreatEmptyAsMissing] = useState(false);
  const [revision, setRevision] = useState(0);
  const [preview, setPreview] = useState<{
    file: File;
    version: number;
    previewToken: string;
    entries: unknown[];
    issues: { row: number; message: string }[];
    treatEmptyAsMissing: boolean;
  }>();
  const [importPending, setImportPending] = useState(false);
  // No assumed default: this is a client-only app, so phones never flash the desktop layout.
  const isDesktop = useMediaQuery("(min-width: 64rem)");
  const leaveGuard = useLeaveGuard(unsaved);
  const [toolsOpen, setToolsOpen] = useState(false);

  useEffect(() => {
    if (dirty.current) return;
    setLoadedVersion(userProgress?.data?.version ?? null);
    setMissingList(userProgress?.data?.missingList);
    setDuplicatesList(userProgress?.data?.duplicatesList);
    setCollectedList(userProgress?.data?.collectedList);
  }, [userProgress?.data]);

  useEffect(() => {
    if (!dirty.current) setLoadedChecklistVersion(checklist?.version);
  }, [checklist?.version]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExcelImport = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file || !id) return;
    setImportPending(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("treatEmptyAsMissing", String(treatEmptyAsMissing));
      const response = await api.http.post(
        `/user-checklists/${id}/import/preview`,
        formData,
      );
      setPreview({ file, ...response.data.data, treatEmptyAsMissing });
    } catch {
      toast.error(t("collection_edit.preview_error"));
    } finally {
      setImportPending(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };
  const commitImport = async () => {
    if (!preview || !id) return;
    setImportPending(true);
    try {
      const formData = new FormData();
      formData.append("file", preview.file);
      formData.append(
        "treatEmptyAsMissing",
        String(preview.treatEmptyAsMissing),
      );
      formData.append("expectedVersion", String(preview.version));
      formData.append("previewToken", preview.previewToken);
      await api.http.post(`/user-checklists/${id}/import/commit`, formData);
      await refetchProgress();
      setPreview(undefined);
      void queryClient.invalidateQueries({
        queryKey: ["collection-summaries"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["checklists", "cards", id],
      });
      setRevision((value) => value + 1);
      toast.success(t("collection_edit.import_success"));
    } catch {
      toast.error(t("collection_edit.commit_error"));
    } finally {
      setImportPending(false);
    }
  };

  const handleSave = async () => {
    if (!id || updateMutation.isPending || stale) return;
    try {
      await updateMutation.mutateAsync({
        id,
        data: {
          expectedVersion: loadedVersion,
          expectedChecklistVersion: loadedChecklistVersion,
          missingList,
          duplicatesList,
          collectedList,
        },
      });
      void queryClient.invalidateQueries({
        queryKey: ["collection-summaries"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["checklists", "cards", id],
      });
      await refetchProgress();
      dirty.current = false;
      setUnsaved(false);
      toast.success(t("collection_edit.success"));
      setRevision((value) => value + 1);
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        // The conflict panel explains this one; no toast on top of it.
        setStale(true);
        await Promise.all([refetchProgress(), refetchChecklist()]);
        return;
      }
      toast.error(t("collection_edit.save_error"));
    }
  };

  const loading = checklistLoading || progressLoading;

  if (loading) {
    return (
      <Layout>
        <div
          role="status"
          aria-label={t("common.loading")}
          className="grid gap-6"
        >
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </Layout>
    );
  }

  if (!checklist) {
    return (
      <Layout>
        <div className="text-center py-20 text-muted-foreground">
          {t("collection.not_found")}
        </div>
      </Layout>
    );
  }

  const saveButton = (className?: string) => (
    <Button
      type="submit"
      form="collection-edit-form"
      loading={updateMutation.isPending}
      disabled={stale}
      className={className}
    >
      <Save className="size-4" aria-hidden="true" />
      {updateMutation.isPending ? t("common.loading") : t("collection_edit.save")}
    </Button>
  );

  // One divided stack: the desktop aside wraps it in a surface, the mobile sheet shows it bare.
  const tools = (
    <div className="grid min-w-0 gap-6 divide-y divide-wax-line wrap-anywhere [&>*:not(:first-child)]:pt-6">
      <section aria-labelledby="collection-import-title" className="grid gap-3">
        <div>
          <h2 id="collection-import-title" className="font-display text-lg font-bold text-wax-ink">
            {t("collection_edit.import_excel")}
          </h2>
          <p className="mt-1 text-sm text-wax-muted">{t("collection_edit.import_help")}</p>
        </div>
        {/* The option applies when the file is read, so it comes before the file picker. */}
        <label
          htmlFor="treatEmptyAsMissing"
          className="flex min-h-11 cursor-pointer items-start gap-2.5 text-sm font-semibold text-wax-ink"
        >
          <Checkbox
            id="treatEmptyAsMissing"
            className="mt-0.5"
            checked={treatEmptyAsMissing}
            onCheckedChange={(checked) => setTreatEmptyAsMissing(checked === true)}
          />
          <span>
            {t("collection_edit.treat_empty_as_missing")}
            <span className="block text-xs font-normal text-wax-muted">
              {t("collection_edit.treat_empty_hint")}
            </span>
          </span>
        </label>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleExcelImport}
          accept=".xlsx, .xls"
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-fit"
          onClick={() => fileInputRef.current?.click()}
          loading={importPending && !preview}
        >
          <FileSpreadsheet className="size-4" aria-hidden="true" />
          {t("collection_edit.choose_file")}
        </Button>

        {preview && (
          <div role="region" aria-labelledby="collection-preview-title" className="grid gap-3 rounded-lg border border-wax-line bg-wax-input/40 p-3">
            <h3 id="collection-preview-title" className="text-sm font-bold text-wax-ink">
              {t("collection_edit.preview_title", { file: preview.file.name })}
            </h3>
            <p className="text-sm text-wax-muted" role="status">
              {t("collection_edit.preview_summary", { valid: preview.entries.length, errors: preview.issues.length })}
            </p>
            {preview.issues.length > 0 && (
              <>
                <ul className="grid max-h-48 gap-1 overflow-auto overscroll-contain rounded-md border border-danger-600/30 p-2 text-sm text-danger-600">
                  {preview.issues.map((issue, index) => (
                    <li key={`${issue.row}-${index}`}>
                      {t("collection_edit.preview_issue", { row: issue.row, message: issue.message })}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-wax-muted">{t("collection_edit.preview_fix")}</p>
              </>
            )}
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button
                type="button"
                size="sm"
                loading={importPending}
                disabled={preview.issues.length > 0}
                onClick={commitImport}
              >
                {t("collection_edit.preview_import", { count: preview.entries.length })}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={importPending}
                onClick={() => setPreview(undefined)}
              >
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        )}
      </section>
      {id && (
        <CollectionControls
          id={id}
          title={checklist.name}
          revision={revision}
          onChanged={() => {
            void refetchProgress();
          }}
        />
      )}
    </div>
  );

  return (
    <Layout>
      <div className={cn("wax-workspace-view mx-auto grid w-full max-w-screen-2xl gap-8", !isDesktop && "pb-20")}>
        <div className="flex min-w-0 items-start gap-3 border-b border-wax-line pb-6 sm:gap-4">
          <BackButton to={`/collection/${id}`} />
          <PageHeading
            className="min-w-0 flex-1"
            size="xl"
            title={t("collection_edit.title")}
            description={checklist.name}
            actions={
              isDesktop ? (
                saveButton()
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setToolsOpen(true)}
                  aria-haspopup="dialog"
                >
                  <Settings2 className="size-4" aria-hidden="true" />
                  {t("collection_edit.tools")}
                </Button>
              )
            }
          />
        </div>

        <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]">
          <div className="grid min-w-0 gap-6">
            <Surface className="rounded-xl p-4 sm:p-7">
              {stale && (
                <div className="mb-4 grid gap-2 text-sm" role="alert">
                  <p>{t("collection.progress_conflict")}</p>
                  <dl>
                    <div><dt>{t("collection.latest_owned")}</dt><dd>{userProgress?.data?.collectedList || "—"}</dd></div>
                    <div><dt>{t("collection.latest_wanted")}</dt><dd>{userProgress?.data?.missingList || "—"}</dd></div>
                    <div><dt>{t("collection.latest_offered")}</dt><dd>{userProgress?.data?.duplicatesList || "—"}</dd></div>
                  </dl>
                  <Button type="button" variant="outline" onClick={() => {
                    setLoadedVersion(userProgress?.data?.version ?? null);
                    setLoadedChecklistVersion(checklist?.version);
                    setStale(false);
                  }}>{t("collection.keep_edits")}</Button>
                </div>
              )}
              <form
                id="collection-edit-form"
                className="grid min-w-0 gap-6 sm:gap-8"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSave();
                }}
              >
                <Field
                  label={t("collection_edit.missing_list")}
                  hint={t("collection_edit.missing_hint")}
                >
                  <Textarea
                    value={missingList ?? ""}
                    onChange={(event) => { markDirty(); setMissingList(event.target.value); }}
                    placeholder="1, 2(2), 3(4)..."
                    className="min-h-32 text-base leading-relaxed sm:text-sm"
                  />
                </Field>
                <Field
                  label={t("collection_edit.duplicates")}
                  hint={t("collection_edit.duplicates_hint")}
                >
                  <Textarea
                    value={duplicatesList ?? ""}
                    onChange={(event) => { markDirty(); setDuplicatesList(event.target.value); }}
                    placeholder="10, 15, 22(2), 104..."
                    className="min-h-32 text-base leading-relaxed sm:text-sm"
                  />
                </Field>
                <Field label={t("collection_edit.my_collection")}>
                  <Textarea
                    value={collectedList ?? ""}
                    onChange={(event) => { markDirty(); setCollectedList(event.target.value); }}
                    placeholder="1, 2, 3, 5, 6, 7, 8..."
                    className="min-h-32 text-base leading-relaxed sm:text-sm"
                  />
                </Field>
              </form>
            </Surface>
          </div>

          {isDesktop && (
            <Surface role="complementary" aria-label={t("collection_edit.tools_title")} className="sticky top-6 rounded-xl p-5">
              {tools}
            </Surface>
          )}
        </div>
      </div>
      {!isDesktop && (
        <>
          {/* Sticky save bar above the mobile nav, so saving never needs a scroll back to the top. */}
          <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 border-t border-wax-line bg-wax-card px-4 py-2.5 xl:bottom-0">
            <p className="min-w-0 flex-1 truncate text-xs font-semibold text-wax-muted" aria-live="polite">
              {unsaved ? t("collection_edit.unsaved") : t("collection_edit.saved")}
            </p>
            {saveButton("shrink-0")}
          </div>
          <Dialog.Root open={toolsOpen} onOpenChange={setToolsOpen}>
            <Dialog.Content placement="end" className="gap-5 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <header className="flex items-center justify-between gap-3">
                <Dialog.Title className="font-display text-xl font-bold">{t("collection_edit.tools_title")}</Dialog.Title>
                <Dialog.Close asChild>
                  <IconButton variant="outline" aria-label={t("common.close")}>
                    <X aria-hidden="true" className="size-5" />
                  </IconButton>
                </Dialog.Close>
              </header>
              <Dialog.Description className="sr-only">{t("collection_edit.tools_description")}</Dialog.Description>
              {tools}
            </Dialog.Content>
          </Dialog.Root>
        </>
      )}
      <AlertDialog.Root open={Boolean(leaveGuard.pending)} onOpenChange={(open) => !open && leaveGuard.stay()}>
        <AlertDialog.Content size="sm">
          <AlertDialog.Title>{t("collection_edit.leave_title")}</AlertDialog.Title>
          <AlertDialog.Description>{t("collection_edit.leave_description")}</AlertDialog.Description>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="outline" tone="primary">
                {t("collection_edit.leave_stay")}
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button tone="danger" onClick={leaveGuard.leave}>
                {t("collection_edit.leave_confirm")}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </Layout>
  );
}

/**
 * Asks before unsaved edits are lost: native prompt on reload or tab close, confirm dialog on in-app link clicks.
 * shortcut: the browser back gesture is not caught (BrowserRouter has no useBlocker); move to a data router to cover it.
 */
function useLeaveGuard(active: boolean) {
  const navigate = useNavigate();
  const [pending, setPending] = useState<string>();
  useEffect(() => {
    if (!active) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.origin !== window.location.origin) return;
      if (link.pathname === window.location.pathname) return;
      // Capture phase runs before React Router's Link handler, which skips prevented clicks.
      event.preventDefault();
      event.stopPropagation();
      setPending(`${link.pathname}${link.search}${link.hash}`);
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);
  return {
    pending,
    stay: () => setPending(undefined),
    leave: () => {
      const to = pending;
      setPending(undefined);
      if (to) navigate(to);
    },
  };
}
