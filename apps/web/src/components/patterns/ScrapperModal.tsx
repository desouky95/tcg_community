import { zodResolver } from "@hookform/resolvers/zod";
import { useStartScrapperJob } from "@tcg/react-query";
import { AlertDialog, Button, Dialog, Field, IconButton, Input } from "@tcg/ui-web";
import { Plus, Trash, X } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import z from "zod";

const maxSources = 20;
const schema = z.object({
  collections: z.array(z.object({ url: z.string().trim().pipe(z.httpUrl()) }))
    .min(1)
    .max(maxSources),
});

type ScrapeSources = z.infer<typeof schema>;

export function ScrapperModal() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const startJob = useStartScrapperJob();
  const {
    control,
    register,
    reset,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ScrapeSources>({
    mode: "onTouched",
    resolver: zodResolver(schema),
    defaultValues: { collections: [{ url: "" }] },
  });
  const { append, fields, remove } = useFieldArray({ control, name: "collections" });

  const close = () => {
    setConfirmDiscard(false);
    setOpen(false);
    reset();
    startJob.reset();
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) setOpen(true);
    else if (!isSubmitting) {
      if (isDirty) setConfirmDiscard(true);
      else close();
    }
  };

  const submit = handleSubmit(async ({ collections }) => {
    try {
      await startJob.mutateAsync(collections.map(({ url }) => url));
    } catch {
      return;
    }
    close();
    toast.success(t("admin.scraper.queued"));
  });

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        <Button>
          <Plus aria-hidden="true" className="size-4" />
          {t("admin.scraper.new_job")}
        </Button>
      </Dialog.Trigger>
      <Dialog.Content size="sm">
        <form onSubmit={submit} noValidate>
          <Dialog.Header className="grid-cols-[minmax(0,1fr)_auto] items-start">
            <div className="grid gap-2">
              <Dialog.Title>{t("admin.scraper.new_job")}</Dialog.Title>
              <Dialog.Description>{t("admin.scraper.source_description")}</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <IconButton aria-label={t("common.close")} variant="ghost" disabled={isSubmitting}>
                <X aria-hidden="true" className="size-4" />
              </IconButton>
            </Dialog.Close>
          </Dialog.Header>
          <Dialog.Body className="grid gap-4">
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-start gap-2">
                <Field
                  className="min-w-0 flex-1"
                  label={t("admin.scraper.source_url", { index: index + 1 })}
                  error={errors.collections?.[index]?.url && t("admin.scraper.invalid_url")}
                >
                  <Input
                    {...register(`collections.${index}.url`)}
                    type="url"
                    dir="ltr"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={isSubmitting}
                  />
                </Field>
                {fields.length > 1 && (
                  <IconButton
                    aria-label={t("admin.scraper.remove_source", { index: index + 1 })}
                    className="mt-6"
                    variant="ghost"
                    disabled={isSubmitting}
                    onClick={() => remove(index)}
                  >
                    <Trash aria-hidden="true" className="size-4" />
                  </IconButton>
                )}
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              tone="primary"
              className="justify-self-start"
              onClick={() => append({ url: "" })}
              disabled={isSubmitting || fields.length >= maxSources}
            >
              <Plus aria-hidden="true" className="size-4" />
              {t("admin.scraper.add_source")}
            </Button>
            {startJob.isError && (
              <p role="alert" className="text-sm font-semibold text-status-danger-fg">
                {t("admin.scraper.queue_error")}
              </p>
            )}
            <Button type="submit" loading={isSubmitting}>
              {t("admin.scraper.queue_job")}
            </Button>
          </Dialog.Body>
        </form>
        <AlertDialog.Root open={confirmDiscard} onOpenChange={setConfirmDiscard}>
          <AlertDialog.Content>
            <AlertDialog.Title>{t("admin.scraper.discard_title")}</AlertDialog.Title>
            <AlertDialog.Description>{t("admin.scraper.discard_description")}</AlertDialog.Description>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button variant="outline" tone="primary">{t("admin.scraper.keep_editing")}</Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button tone="danger" onClick={close}>{t("admin.scraper.discard")}</Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Root>
      </Dialog.Content>
    </Dialog.Root>
  );
}
