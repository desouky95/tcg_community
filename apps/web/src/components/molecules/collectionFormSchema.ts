import type { TFunction } from "i18next";
import z from "zod";

const MAX_COVER_IMAGE_SIZE = 5 * 1024 * 1024;
const COVER_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Shared by the create and edit checklist forms. */
export const collectionFormSchema = (t: TFunction) =>
  z.object({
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
    categoryId: z
      .string()
      .min(1, t("admin.collections.errors.category_required")),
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

export type CollectionFormValues = z.infer<
  ReturnType<typeof collectionFormSchema>
>;
