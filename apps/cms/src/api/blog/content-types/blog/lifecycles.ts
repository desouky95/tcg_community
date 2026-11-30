import { errors } from "@strapi/utils";

type BlogData = {
  publishedAt?: Date | string | null;
  markdownEn?: string | null;
  markdownAr?: string | null;
  contentEn?: unknown[] | null;
  contentAr?: unknown[] | null;
};

export default {
  // Strapi publishes a draft by inserting a new published row.
  beforeCreate({ params: { data } }: { params: { data: BlogData } }) {
    if (!data.publishedAt) return;

    const hasEnglish = data.markdownEn?.trim() || data.contentEn?.length;
    const hasArabic = data.markdownAr?.trim() || data.contentAr?.length;
    if (!hasEnglish || !hasArabic) {
      throw new errors.ValidationError("Add English and Arabic blog content before publishing.");
    }
  },
};
