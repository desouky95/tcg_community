import { Field, Input, Select } from "@tcg/ui-web";
import type { TFunction } from "i18next";
import { FileImage, FileSpreadsheet } from "lucide-react";
import type { ReactNode } from "react";
import { Controller, type Control } from "react-hook-form";
import { CategoriesSelect } from "../patterns/CategoriesSelect";
import type { CollectionFormValues } from "./collectionFormSchema";

type FormControl = Control<CollectionFormValues>;

const dropClass =
  "focus-within:ring-ring/20 flex min-h-28 cursor-pointer items-center gap-4 rounded-lg border border-dashed border-wax-line bg-wax-input/50 p-5 transition-colors hover:border-ring focus-within:ring-4";
const sizeLabel = (file: File) => `${(file.size / 1024).toFixed(1)} KB`;

export function SpreadsheetField({
  t,
  hint,
  file,
  onFile,
  children,
}: {
  t: TFunction;
  hint: string;
  file: File | null;
  onFile: (file: File | null) => void;
  children?: ReactNode;
}) {
  return (
    <Field label={t("admin.collections.xlsx")} hint={hint}>
      <label className={dropClass}>
        <FileSpreadsheet
          aria-hidden="true"
          className="size-8 shrink-0 text-primary-600"
        />
        <span className="min-w-0">
          <strong className="block truncate text-sm text-wax-ink">
            {file?.name ?? t("admin.collections.upload_help")}
          </strong>
          <span className="mt-1 block text-xs text-wax-muted">
            {file ? sizeLabel(file) : t("admin.collections.file_types")}
          </span>
        </span>
        <input
          type="file"
          accept=".xlsx,.xls"
          className="sr-only"
          aria-label={t("admin.collections.xlsx")}
          onChange={(event) => onFile(event.target.files?.[0] ?? null)}
        />
      </label>
      {children}
    </Field>
  );
}

export function CoverImageField({
  control,
  t,
  hint,
  currentUrl,
  currentAlt,
}: {
  control: FormControl;
  t: TFunction;
  hint: string;
  currentUrl?: string | null;
  currentAlt?: string;
}) {
  return (
    <Controller
      control={control}
      name="coverImage"
      render={({ field, fieldState }) => (
        <Field
          label={t("admin.collections.cover_image")}
          hint={hint}
          invalid={fieldState.invalid}
          error={fieldState.error?.message}
        >
          <label className={dropClass}>
            {currentUrl && !field.value ? (
              <img
                src={currentUrl}
                alt={currentAlt ?? ""}
                className="size-16 shrink-0 rounded-md object-cover"
              />
            ) : (
              <FileImage
                aria-hidden="true"
                className="size-8 shrink-0 text-primary-600"
              />
            )}
            <span className="min-w-0">
              <strong className="block truncate text-sm text-wax-ink">
                {field.value?.name ??
                  t("admin.collections.cover_image_upload_help")}
              </strong>
              <span className="mt-1 block text-xs text-wax-muted">
                {field.value
                  ? sizeLabel(field.value)
                  : t("admin.collections.cover_image_file_types")}
              </span>
            </span>
            <input
              ref={field.ref}
              name={field.name}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label={t("admin.collections.cover_image")}
              onBlur={field.onBlur}
              onChange={(event) =>
                field.onChange(event.target.files?.[0] ?? null)
              }
            />
          </label>
        </Field>
      )}
    />
  );
}

export function ChecklistDetailsFields({
  control,
  t,
}: {
  control: FormControl;
  t: TFunction;
}) {
  return (
    <>
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <Field
            label={t("admin.collections.name")}
            invalid={fieldState.invalid}
            error={fieldState.error?.message}
          >
            <Input
              required
              {...field}
              placeholder={t("admin.collections.name_placeholder")}
            />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="type"
        render={({ field, fieldState }) => (
          <Field
            label={t("admin.collections.type")}
            error={fieldState.error?.message}
          >
            <Select.Root onValueChange={field.onChange} value={field.value}>
              <Select.Trigger>
                <Select.Value
                  placeholder={t("admin.collections.type_placeholder")}
                />
              </Select.Trigger>
              <Select.Content>
                <Select.Group>
                  <Select.Item value="sticker">
                    {t("admin.collections.sticker")}
                  </Select.Item>
                  <Select.Item value="card">
                    {t("admin.collections.card")}
                  </Select.Item>
                </Select.Group>
              </Select.Content>
            </Select.Root>
          </Field>
        )}
      />
      <Controller
        control={control}
        name="year"
        render={({ field, fieldState }) => (
          <Field
            label={t("admin.collections.year")}
            invalid={fieldState.invalid}
            error={fieldState.error?.message}
          >
            <Input
              required
              type="number"
              min={1800}
              max={2200}
              {...field}
              placeholder={t("admin.collections.year_placeholder")}
            />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="totalCards"
        render={({ field, fieldState }) => (
          <Field
            label={t("admin.collections.total")}
            invalid={fieldState.invalid}
            error={fieldState.error?.message}
          >
            <Input
              required
              type="number"
              min={0}
              {...field}
              placeholder={t("admin.collections.total_placeholder")}
            />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="categoryId"
        render={({ field, fieldState }) => (
          <Field
            label={t("admin.collections.category")}
            invalid={fieldState.invalid}
            error={fieldState.error?.message}
          >
            <CategoriesSelect
              onValueChange={field.onChange}
              value={field.value}
            />
          </Field>
        )}
      />
    </>
  );
}
