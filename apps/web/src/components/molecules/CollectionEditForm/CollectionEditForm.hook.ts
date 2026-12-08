import { zodResolver } from "@hookform/resolvers/zod";
import type { Checklist } from "@tcg/api-contracts";
import { useDeleteChecklist, useUnpublishChecklist, useUpdateChecklist } from "@tcg/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import z from "zod";
import { isAxiosError } from "axios";

const MAX_COVER_IMAGE_SIZE = 5 * 1024 * 1024;
const COVER_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const useCollectionEditForm = ({
  checklist,
  reload,
}: {
  checklist: Checklist;
  reload: () => Promise<Checklist | undefined>;
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const updateChecklist = useUpdateChecklist();
  const archiveChecklist = useDeleteChecklist();
  const unpublishChecklist = useUnpublishChecklist();

  const [checklistFile, setChecklistFileState] = useState<File | null>(null);
  const [replaceBases, setReplaceBases] = useState(false);
  const [replaceVariants, setReplaceVariants] = useState(false);
  const [expectedVersion, setExpectedVersion] = useState(checklist.version);
  const [needsReview, setNeedsReview] = useState(false);
  const [message, setMessage] = useState("");
  const [titles, setTitles] = useState<{ number: string; before: string; after: string; key: string }[]>([]);
  const [titlesConfirmed, setTitlesConfirmed] = useState(false);
  const setChecklistFile = (file: File | null) => {
    setChecklistFileState(file);
    setTitles([]);
    setTitlesConfirmed(false);
  };
  const reviewLatest = async () => {
    const latest = await reload();
    if (!latest || latest.status === "archived") return;
    setExpectedVersion(latest.version);
    setNeedsReview(false);
    setMessage("");
  };

  const schema = z.object({
    name: z.string().min(3, t("admin.collections.errors.name_min")),
    type: z.enum(["sticker", "card"]),
    year: z
      .string()
      .regex(/^\d{4}$/, t("admin.collections.errors.year_format"))
      .refine((value) => Number(value) >= 1800 && Number(value) <= 2200, {
        message: t("admin.collections.errors.year_range"),
      }),
    totalCards: z
      .string()
      .regex(/^\d+$/, t("admin.collections.errors.total_number")),
    categoryId: z.string().min(1, t("admin.collections.errors.category_required")),
    coverImage: z
      .custom<File | null>(
        (value) => value === null || value instanceof File,
        t("admin.collections.errors.cover_type"),
      )
      .refine(
        (file) => !file || COVER_IMAGE_TYPES.includes(file.type),
        t("admin.collections.errors.cover_type"),
      )
      .refine(
        (file) => !file || file.size <= MAX_COVER_IMAGE_SIZE,
        t("admin.collections.errors.cover_size"),
      ),
  });

  type CollectionFormValues = z.infer<typeof schema>;

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CollectionFormValues>({
    mode: "all",
    resolver: zodResolver(schema),
    defaultValues: {
      name: checklist.name,
      type: checklist.type,
      year: checklist.year.toString(),
      totalCards: checklist.totalCards.toString(),
      categoryId: checklist.subcategory?.slug ?? checklist.category?.slug ?? "",
      coverImage: null,
    },
  });

  const saving = updateChecklist.isPending;

  const onSubmit = handleSubmit(async (data) => {
    if (needsReview || (titles.length && !titlesConfirmed)) return;
    try {
      const payload = new FormData();
      payload.append("name", data.name.trim());
      payload.append("type", data.type);
      payload.append("year", data.year);
      payload.append("totalCards", data.totalCards);
      payload.append("categoryId", data.categoryId);
      if (expectedVersion !== undefined) payload.append("expectedChecklistVersion", String(expectedVersion));
      if (checklistFile) {
        payload.append("file", checklistFile);
        payload.append("replaceBases", String(replaceBases));
        payload.append("replaceVariants", String(replaceVariants));
        if (titlesConfirmed) {
          for (const title of titles) payload.append("confirmedTitles[]", title.key);
        }
      }
      if (data.coverImage) payload.append("coverImage", data.coverImage);

      await updateChecklist.mutateAsync({
        id: String(checklist.id),
        data: payload,
      });
      toast.success(t("admin.collections.updated"));

      navigate("/admin/collections");
    } catch (error) {
      if (isAxiosError(error)) {
        const detail = error.response?.data?.error;
        setMessage(detail?.message ?? t("admin.collections.errors.save"));
        setTitlesConfirmed(false);
        setTitles(detail?.titleConflicts ?? []);
        if (error.response?.status === 409 && !detail?.titleConflicts?.length) {
          setNeedsReview(true);
          await reload();
        }
      } else {
        setMessage(t("admin.collections.errors.save"));
      }
    }
  });
  const archive = async () => {
    if (needsReview || !expectedVersion) return;
    try {
      await archiveChecklist.mutateAsync({ id: String(checklist.id), version: expectedVersion });
      toast.success(t("admin.collections.deleted"));
      navigate("/admin/collections");
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        setNeedsReview(true);
        setTitles([]);
        setTitlesConfirmed(false);
        await reload();
      }
      setMessage(isAxiosError(error) ? error.response?.data?.error?.message ?? t("admin.collections.errors.delete") : t("admin.collections.errors.delete"));
    }
  };
  const unpublish = async () => {
    if (needsReview || !expectedVersion) return;
    try {
      await unpublishChecklist.mutateAsync({ id: String(checklist.id), version: expectedVersion });
      toast.success(t("admin.collections.unpublished"));
      const latest = await reload();
      if (latest) setExpectedVersion(latest.version);
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        setNeedsReview(true);
        await reload();
      }
      setMessage(isAxiosError(error) ? error.response?.data?.error?.message ?? t("admin.collections.errors.unpublish") : t("admin.collections.errors.unpublish"));
    }
  };
  return {
    saving,
    handleSubmit: onSubmit,
    control,
    checklistFile,
    setChecklistFile,
    replaceBases, setReplaceBases, replaceVariants, setReplaceVariants,
    needsReview, reviewLatest, message, titles, titlesConfirmed, setTitlesConfirmed,
    archive, archiving: archiveChecklist.isPending,
    unpublish, unpublishing: unpublishChecklist.isPending,
    t,
    errors,
    checklist,
  };
};
