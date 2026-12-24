import { AlertDialog, Button, PageHeading, Surface, Tabs } from "@tcg/ui-web";
import { useCollectionEditForm } from "./CollectionEditForm.hook";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import type { Checklist } from "@tcg/api-contracts";
import { useChecklist } from "@tcg/react-query";
import { useTranslation } from "react-i18next";
import { CollectionCardsTable } from "../../checklists/CollectionCardsTable";
import { CardImagesPanel } from "../../checklists/CardImagesPanel";
import useStore from "../../../store/useStore";
import {
  ChecklistDetailsFields,
  CoverImageField,
  SpreadsheetField,
} from "../CollectionFormFields";

const EditForm = ({ checklist, reload }: { checklist: Checklist; reload: () => Promise<Checklist | undefined> }) => {
  const {
    control,
    handleSubmit,
    saving,
    checklistFile,
    setChecklistFile,
    replaceBases, setReplaceBases, replaceVariants, setReplaceVariants,
    needsReview, reviewLatest, message, titles, titlesConfirmed, setTitlesConfirmed,
    archive, archiving, unpublish, unpublishing,
    t,
  } = useCollectionEditForm({ checklist, reload });
  const canArchive = useStore((state) => state.user?.role !== "user");

  return (
    <div className="grid gap-8">
      <Surface className="rounded-xl p-5 sm:p-7">
        <form onSubmit={handleSubmit} className="grid gap-6">
          {message && <p role="alert" className="text-sm font-semibold text-status-danger-fg">{message}</p>}
          {needsReview && checklist.status !== "archived" && (
            <div className="grid gap-2">
              <p className="text-sm">{t("admin.collections.review_revision", { name: checklist.name, version: checklist.version })}</p>
              <Button type="button" variant="outline" onClick={() => void reviewLatest()}>
                {t("admin.collections.confirm_revision")}
              </Button>
            </div>
          )}
          {titles.length > 0 && (
            <fieldset className="grid gap-2">
              <legend>{t("admin.collections.review_titles")}</legend>
              <ul className="list-disc ps-5">{titles.map((title) => (
                <li key={title.key}><bdi>{title.number}</bdi> {t("admin.collections.title_change", { before: title.before, after: title.after })}</li>
              ))}</ul>
              <label className="flex items-center gap-2"><input type="checkbox" checked={titlesConfirmed}
                onChange={(event) => setTitlesConfirmed(event.target.checked)} />
                {t("admin.collections.confirm_titles")}
              </label>
            </fieldset>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <SpreadsheetField
              t={t}
              hint={t("admin.collections.file_edit_hint")}
              file={checklistFile}
              onFile={setChecklistFile}
            >
              {checklistFile && (
                <div className="grid gap-2 pt-3 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={replaceBases}
                    onChange={(event) => setReplaceBases(event.target.checked)} />
                    {t("admin.collections.replace_bases")}
                  </label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={replaceVariants}
                    onChange={(event) => setReplaceVariants(event.target.checked)} />
                    {t("admin.collections.replace_variants")}
                  </label>
                </div>
              )}
            </SpreadsheetField>
            <CoverImageField
              control={control}
              t={t}
              hint={t("admin.collections.cover_image_edit_hint")}
              currentUrl={checklist.coverImageUrl}
              currentAlt={checklist.name}
            />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <ChecklistDetailsFields control={control} t={t} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-wax-line pt-6">
            {canArchive && checklist.status !== "archived" && (
              <AlertDialog.Root>
                <AlertDialog.Trigger asChild>
                  <Button type="button" variant="outline" tone="danger" disabled={needsReview}>{t("admin.collections.delete")}</Button>
                </AlertDialog.Trigger>
                <AlertDialog.Content>
                  <AlertDialog.Title>{t("admin.collections.delete_title")}</AlertDialog.Title>
                  <AlertDialog.Description>{t("admin.collections.delete_description", { name: checklist.name })}</AlertDialog.Description>
                  <div className="mt-6 flex justify-end gap-3">
                    <AlertDialog.Cancel asChild><Button variant="outline">{t("common.cancel")}</Button></AlertDialog.Cancel>
                    <AlertDialog.Action asChild><Button tone="danger" loading={archiving} onClick={() => void archive()}>
                      {t("admin.collections.confirm_delete")}
                    </Button></AlertDialog.Action>
                  </div>
                </AlertDialog.Content>
              </AlertDialog.Root>
            )}
            {checklist.status === "published" && (
              <Button type="button" variant="outline" loading={unpublishing} disabled={needsReview} onClick={() => void unpublish()}>
                {t("admin.collections.unpublish")}
              </Button>
            )}
            <Button type="submit" loading={saving} disabled={checklist.status === "archived" || needsReview || (titles.length > 0 && !titlesConfirmed)}>
              {t(checklist.status === "published" ? "admin.collections.save" : "admin.collections.publish")}
            </Button>
          </div>
        </form>
      </Surface>
    </div>
  );
};

export const CollectionEditForm = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const checklistQuery = useChecklist(id, {
    withParams: true,
    query: { expand: "category,subcategory" },
  });

  if (checklistQuery.isLoading) {
    return (
      <p role="status" className="text-wax-muted">
        {t("common.loading")}
      </p>
    );
  }

  if (checklistQuery.isError || !checklistQuery.data) {
    return (
      <Surface className="rounded-xl p-6" role="alert">
        <p className="font-bold text-wax-ink">
          {t("admin.collections.errors.not_found")}
        </p>
        <Button asChild variant="outline" tone="primary" className="mt-4">
          <Link to="/admin/collections">{t("admin.collections.back")}</Link>
        </Button>
      </Surface>
    );
  }

  return (
    <>
      <PageHeading
        title={t("admin.collections.edit_title")}
        description={t("admin.collections.edit_description")}
        actions={
          <Button asChild variant="outline" tone="primary">
            <Link to="/admin/collections">
              <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
              {t("admin.collections.back")}
            </Link>
          </Button>
        }
      />
      <Tabs.Root defaultValue="form">
        <Tabs.List className="sticky top-18 z-20 bg-background">
          <Tabs.Trigger value="form">
            {t("admin.collections.form")}
          </Tabs.Trigger>
          <Tabs.Trigger value="checklist">
            {t("admin.collections.checklist")}
          </Tabs.Trigger>
          <Tabs.Trigger value="images">
            {t("admin.collections.images")}
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="form">
          <EditForm
            key={checklistQuery.data.id}
            checklist={checklistQuery.data}
            reload={async () => (await checklistQuery.refetch()).data}
          />
        </Tabs.Content>
        <Tabs.Content value="checklist">
          <CollectionCardsTable checklistId={String(checklistQuery.data.id)} />
        </Tabs.Content>
        <Tabs.Content value="images">
          <CardImagesPanel checklistId={String(checklistQuery.data.id)} />
        </Tabs.Content>
      </Tabs.Root>
    </>
  );
};
