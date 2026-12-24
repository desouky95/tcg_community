import { Button, PageHeading, Surface } from "@tcg/ui-web";
import { useCollectionAddForm } from "./CollectionAddForm.hook";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import {
  ChecklistDetailsFields,
  CoverImageField,
  SpreadsheetField,
} from "../CollectionFormFields";

export const CollectionAddForm = () => {
  const {
    control,
    handleSubmit,
    saving,
    checklistFile,
    setChecklistFile,
    t,
  } = useCollectionAddForm();

  return (
    <div className="grid gap-8">
      <PageHeading
        title={t("admin.collections.create_title")}
        description={t("admin.collections.create_description")}
        actions={
          <Button asChild variant="outline" tone="primary">
            <Link to="/admin/collections">
              <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
              {t("admin.collections.back")}
            </Link>
          </Button>
        }
      />
      <Surface className="rounded-xl p-5 sm:p-7">
        <form onSubmit={handleSubmit} className="grid gap-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <SpreadsheetField
              t={t}
              hint={t("admin.collections.file_create_hint")}
              file={checklistFile}
              onFile={setChecklistFile}
            />
            <CoverImageField
              control={control}
              t={t}
              hint={t("admin.collections.cover_image_create_hint")}
            />
            <ChecklistDetailsFields control={control} t={t} />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-wax-line pt-6">
            <Button type="submit" loading={saving}>
              {t("admin.collections.publish")}
            </Button>
          </div>
        </form>
      </Surface>
    </div>
  );
};
