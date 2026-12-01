import { errors } from "@strapi/utils";

type MarkdownSection = { __component?: string; id?: number; bodyEn?: string | null; bodyAr?: string | null };
type BlogData = {
  publishedAt?: Date | string | null;
  markdownEn?: string | null;
  markdownAr?: string | null;
  contentEn?: unknown[] | null;
  contentAr?: unknown[] | null;
  sections?: MarkdownSection[] | null;
};

// The DB layer may pass dynamic-zone items as component references, so load bodies by id when absent.
async function markdownSections(sections: MarkdownSection[] = []) {
  const markdown = sections.filter((s) => s.__component === "editorial.markdown");
  const ids = markdown.filter((s) => s.bodyEn === undefined && s.bodyAr === undefined && s.id).map((s) => s.id!);
  const loaded: MarkdownSection[] = ids.length
    ? await strapi.db.query("editorial.markdown").findMany({ where: { id: { $in: ids } }, select: ["bodyEn", "bodyAr"] })
    : [];
  return [...markdown.filter((s) => !ids.includes(s.id!)), ...loaded];
}

export default {
  // Strapi publishes a draft by inserting a new published row.
  async beforeCreate({ params: { data } }: { params: { data: BlogData } }) {
    if (!data.publishedAt) return;

    const sections = await markdownSections(data.sections ?? []);
    const hasEnglish = data.markdownEn?.trim() || data.contentEn?.length || sections.some((s) => s.bodyEn?.trim());
    const hasArabic = data.markdownAr?.trim() || data.contentAr?.length || sections.some((s) => s.bodyAr?.trim());
    if (!hasEnglish || !hasArabic) {
      throw new errors.ValidationError("Add English and Arabic blog content before publishing.");
    }
  },
};
